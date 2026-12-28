import {spawn} from 'node:child_process';
import {askLimits} from './ai-forecast.mjs';
import {codexEnv,codexReady} from './factory-providers.mjs';
import {returnsAt} from './web/ai-time.mjs';

// What each AI account has left, for the accounts page. Asking costs nothing: Codex
// and Claude both answer from the login of the account, without calling a model.
// No name, address or login data of an account is read or passed on.
export function readClaude(text,now=Date.now()){
 const line=name=>{
  const m=new RegExp('^\\s*Current '+name+'[^:\\n]*: (\\d+(?:\\.\\d+)?)% used([^\\n]*)','im').exec(text);
  return m&&{used:Number(m[1]),back:returnsAt(m[2],new Date(now))?.getTime()??null};
 };
 const five=line('session'),week=line('week');
 return five||week?{five:five??{used:0,back:null},week:week??{used:0,back:null}}:null;
}
// The same rule as for the writing jobs: the usual login, never a key or another session's settings.
const claudeEnv=()=>Object.fromEntries(Object.entries(codexEnv({})).filter(([k])=>!/^(CLAUDE|ANTHROPIC)/.test(k)));
export function askClaudeLimits(c,{patience=30000}={}){
 return new Promise((done,fail)=>{
  const child=spawn(c.claudePath||'claude',['-p','/usage','--safe-mode','--strict-mcp-config','--no-session-persistence','--output-format','json'],{env:claudeEnv(),stdio:['ignore','pipe','ignore']});
  let text='';const timer=setTimeout(()=>{child.kill();fail(Error('Claude chưa trả lời. Hãy bấm Cập nhật sau ít phút.'))},patience);
  child.once('error',()=>{clearTimeout(timer);fail(Error('Không mở được chương trình Claude.'))});
  child.stdout.on('data',x=>{text+=x});
  child.once('close',()=>{
   clearTimeout(timer);let said='';try{said=String(JSON.parse(text).result??'')}catch{/* Explained below. */}
   const limits=readClaude(said);
   limits?done(limits):fail(Error(/log ?in|not logged/i.test(said)?'Claude đã đăng xuất. Mở Terminal, gõ claude rồi đăng nhập lại.':'Chưa đọc được hạn mức Claude.'));
  });
 });
}
const signedIn=c=>{try{codexReady(c);return true}catch{return false}};
// Every account is asked at the same time. One that does not answer keeps its last
// figures, with the time they were read, and never hides the others.
export function accountDesk({config,ask=askLimits,claude=askClaudeLimits,ready=signedIn,now=Date.now,every=60000}){
 const seen=new Map();let busy=null,tried=0,asked='';
 const homes=c=>[{id:'main',home:undefined},...(Array.isArray(c.codexAccounts)?c.codexAccounts:[]).filter(a=>a?.id&&a.home).map(({id,home})=>({id,home}))];
 const look=async(id,work,explain)=>{
  try{const {five,week}=await work();seen.set(id,{five,week,at:now(),error:null})}
  catch(e){const old=seen.get(id);seen.set(id,{five:old?.five??null,week:old?.week??null,at:old?.at??null,error:explain(e)})}
 };
 return {
  // A window that has started again since the last look counts as full.
  state(){
   const fresh=w=>w&&(w.back&&w.back<=now()?{used:0,back:null}:w);
   return Object.fromEntries([...seen].map(([id,x])=>[id,{...x,five:fresh(x.five),week:fresh(x.week)}]));
  },
  refresh(force=false){
   const c=config(),list=homes(c),key=list.map(a=>a.id).join();
   if(busy)return busy;
   if(!force&&asked===key&&now()-tried<every)return Promise.resolve(this.state());
   tried=now();asked=key;for(const id of seen.keys())if(id!=='claude'&&!list.some(a=>a.id===id))seen.delete(id);
   return busy=Promise.all([
    ...list.map(({id,home})=>{const mine={...c,codexHome:home};return look(id,()=>ask(mine),()=>ready(mine)?'Chưa đọc được hạn mức. Hãy bấm Cập nhật sau ít phút.':'signed-out')}),
    look('claude',()=>claude(c),e=>e.message)
   ]).then(()=>this.state()).finally(()=>{busy=null});
  }
 };
}
