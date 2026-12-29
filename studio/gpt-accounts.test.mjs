import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {accountSignIn,gptAccounts,selectAccount} from './gpt-accounts.mjs';
import {agent} from './factory-providers.mjs';
import {modelSettings} from './model-settings.mjs';

// A stand-in for the Codex program: "login" waits for a file and then signs in.
const program=`#!/usr/bin/env node
const fs=require('fs'),path=require('path'),home=process.env.CODEX_HOME||process.env.TEST_MAIN,signed=path.join(home,'signed'),a=process.argv.slice(2);
if(a[0]==='login'&&a[1]==='status'){if(fs.existsSync(signed)){console.error('Logged in using ChatGPT');process.exit(0)}console.error('Not logged in');process.exit(1)}
if(a[0]==='login'){console.error('If your browser did not open, navigate to this URL:\\n\\nhttps://auth.openai.com/oauth/authorize?x=1\\n');
 setInterval(()=>{if(fs.existsSync(path.join(process.env.TEST_MAIN,'refuse')))process.exit(1);if(fs.existsSync(path.join(process.env.TEST_MAIN,'go'))){fs.writeFileSync(signed,'');process.exit(0)}},20);}
else{fs.writeFileSync(a[a.indexOf('--output-last-message')+1],JSON.stringify({home:path.basename(home)}))}
`;
function setup(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'accounts-')),main=path.join(root,'main'),homes=path.join(root,'homes'),file=path.join(root,'studio/factory.local.json'),codexPath=path.join(root,'codex');
 fs.mkdirSync(main);fs.mkdirSync(path.dirname(file));fs.writeFileSync(path.join(main,'signed'),'');fs.writeFileSync(codexPath,program,{mode:0o755});
 fs.writeFileSync(file,JSON.stringify({includedCodexQuota:true,codexPath,whisperModelPath:'/w'}));
 const old=process.env.TEST_MAIN;process.env.TEST_MAIN=main;
 t.after(()=>{if(old===undefined)delete process.env.TEST_MAIN;else process.env.TEST_MAIN=old;fs.rmSync(root,{recursive:true,force:true})});
 return {root,main,homes,read:()=>JSON.parse(fs.readFileSync(file,'utf8')),write:v=>fs.writeFileSync(file,JSON.stringify(v))};
}
async function until(check){for(let i=0;i<400;i++){if(check())return;await new Promise(r=>setTimeout(r,20))}assert.fail('nothing happened')}

test('An account is added after its own sign-in, and each account keeps its own folder',async t=>{
 const s=setup(t),added=[],signIn=accountSignIn({root:s.root,homes:s.homes,added:id=>added.push(id)});t.after(()=>signIn.stop());
 assert.throws(()=>signIn.start('  '),/tên/);
 signIn.start(' GPT  hai ');await until(()=>signIn.view().url);
 assert.equal(signIn.view().url,'https://auth.openai.com/oauth/authorize?x=1');assert.throws(()=>signIn.start('ba'),/Đang chờ/);
 assert.equal(s.read().codexAccounts,undefined);
 s.write({...s.read(),aiBackup:false});fs.writeFileSync(path.join(s.main,'go'),'');await until(()=>signIn.view().status!=='waiting');
 assert.equal(signIn.view().status,'done');const c=s.read(),[account]=c.codexAccounts;
 assert.equal(account.name,'GPT hai');assert.deepEqual(added,[account.id]);assert.equal(c.aiBackup,false);assert.equal(c.codexHome,undefined);
 assert.equal(fs.statSync(account.home).mode&0o777,0o700);assert.equal(gptAccounts(c).active,'main');assert.equal(gptAccounts({...c,codexMainName:'Của tôi'}).accounts[0].name,'Của tôi');
 // Asked through the chosen account, then through the usual one again.
 const ask=()=>JSON.parse(JSON.stringify(agent('hi',{...s.read(),agentProvider:'codex'},path.join(s.root,'trace.json'),{requireSearch:false}))).home;
 assert.equal(selectAccount(s.root,account.id).active,account.id);assert.equal(ask(),account.id);
 assert.equal(selectAccount(s.root,'main').active,'main');assert.equal(ask(),'main');
 assert.deepEqual(s.read(),c);assert.throws(()=>selectAccount(s.root,'other'),/danh sách/);
 // The same name signs in to the same place again instead of making a second one.
 signIn.start('gpt HAI');await until(()=>signIn.view().status==='done');assert.equal(s.read().codexAccounts.length,1);assert.equal(s.read().codexAccounts[0].home,account.home);
 // The page learns names only, never where a login is kept.
 assert.ok(!JSON.stringify([gptAccounts(s.read()),signIn.view()]).includes(s.root));
});
test('A sign-in that fails, is cancelled or takes too long adds nothing',async t=>{
 const s=setup(t),before=s.read();let signIn=accountSignIn({root:s.root,homes:s.homes});
 signIn.start('hai');signIn.stop();assert.equal(signIn.view(),null);
 fs.writeFileSync(path.join(s.main,'refuse'),'');signIn.start('hai');await until(()=>signIn.view().status==='failed');fs.rmSync(path.join(s.main,'refuse'));
 signIn=accountSignIn({root:s.root,homes:s.homes,limit:50});signIn.start('hai');await until(()=>signIn.view().status==='failed');assert.match(signIn.view().error,/phút/);
 assert.deepEqual(s.read(),before);
});
test('An account whose login is gone cannot be chosen',t=>{
 const s=setup(t),home=path.join(s.homes,'x');fs.mkdirSync(home,{recursive:true});s.write({...s.read(),codexAccounts:[{id:'x',name:'x',home}]});
 assert.throws(()=>selectAccount(s.root,'x'),/đăng nhập lại/);assert.equal(s.read().codexHome,undefined);
});
test('The chosen account shows its own models',t=>{
 const s=setup(t),home=path.join(s.homes,'x');fs.mkdirSync(home,{recursive:true});
 fs.writeFileSync(path.join(home,'models_cache.json'),JSON.stringify({models:[{slug:'gpt-own',display_name:'Own',visibility:'list',supported_reasoning_levels:[]}]}));
 assert.ok(modelSettings({...s.read(),codexHome:home}).script.options.some(o=>o.value==='codex:gpt-own'));
});
