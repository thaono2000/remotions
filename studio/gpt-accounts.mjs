import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawn} from 'node:child_process';
import {insist} from './core.mjs';
import {codexCommand,codexEnv,codexReady,localConfig} from './factory-providers.mjs';
import {store} from './model-settings.mjs';

// Codex keeps one ChatGPT login per home folder, so each account has its own
// folder outside the project. Studio knows only its name and place: the user signs
// in on OpenAI's page, and the login files are never read here.
const HOMES=path.join(os.homedir(),'.codex-accounts'),minutes=10;
const own=c=>(Array.isArray(c.codexAccounts)?c.codexAccounts:[]).filter(a=>a?.id&&a.name&&a.home);
export function gptAccounts(c){
 const list=own(c),now=list.find(a=>a.home===c.codexHome)?.id??'main';
 return {active:now,accounts:[{id:'main',name:c.codexMainName||'Tài khoản chính trên máy'},...list.map(({id,name})=>({id,name}))]};
}
export function selectAccount(root,id){
 const c=localConfig(root),{codexHome,...rest}=c;
 if(id==='main'){store(root,rest);return gptAccounts(rest)}
 const chosen=own(c).find(a=>a.id===id);insist(chosen,'Tài khoản này không có trong danh sách');
 const next={...rest,codexHome:chosen.home};
 try{codexReady(next)}catch{throw Error('“'+chosen.name+'” chưa đăng nhập hoặc đã bị đăng xuất. Bấm “Thêm tài khoản” và nhập đúng tên này để đăng nhập lại.')}
 store(root,next);return gptAccounts(next);
}
export function accountSignIn({root,homes=HOMES,limit=minutes*60000,added=()=>{}}){
 let now=null;
 const view=()=>now&&{name:now.name,status:now.status,url:now.url,error:now.error};
 const stop=()=>{const child=now?.child;now=null;child?.kill()};
 function start(input){
  const name=typeof input==='string'?input.trim().replace(/\s+/g,' '):'';
  insist(name&&name.length<=40,'Đặt tên cho tài khoản, tối đa 40 ký tự');
  insist(now?.status!=='waiting','Đang chờ đăng nhập một tài khoản khác. Hủy lần đó trước.');
  const c=localConfig(root),same=own(c).find(a=>a.name.toLowerCase()===name.toLowerCase());
  insist(c.includedCodexQuota===true,'Chưa xác nhận hạn mức ChatGPT trong factory.local.json');
  const id=same?.id??crypto.randomBytes(5).toString('hex'),home=same?.home??path.join(homes,id);
  fs.mkdirSync(home,{recursive:true,mode:0o700});
  const child=spawn(codexCommand(c),['login'],{env:codexEnv({codexHome:home}),stdio:['ignore','pipe','pipe']}),me=now={name,status:'waiting',url:null,error:null,child};
  let said='';
  const read=x=>{said=(said+x).slice(-8000);me.url??=/https:\/\/auth\.openai\.com\/\S+(?=\s)/.exec(said)?.[0]??null};
  child.stdout.on('data',read);child.stderr.on('data',read);
  const timer=setTimeout(()=>{fail('Quá '+Math.round(limit/60000)+' phút chưa đăng nhập xong. Hãy thử lại.');child.kill()},limit);timer.unref();
  const fail=why=>{if(me.status==='waiting'){me.status='failed';me.error=why}};
  child.once('error',()=>{clearTimeout(timer);fail('Không mở được chương trình Codex.')});
  child.once('close',code=>{
   clearTimeout(timer);
   if(now!==me||me.status!=='waiting')return;
   if(code!==0)return fail('Đăng nhập chưa xong. Hãy thử lại.');
   try{
    codexReady({...c,codexHome:home});
    // Read again: another setting may have been saved while the user signed in.
    const fresh=localConfig(root);
    store(root,{...fresh,codexAccounts:[...own(fresh).filter(a=>a.id!==id),{id,name,home}]});
    me.status='done';added(id);
   }catch(e){me.status='failed';me.error=e.message}
  });
  return view();
 }
 return {start,view,stop};
}
