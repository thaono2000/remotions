import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {codexCatalog,modelSettings,saveModelSettings} from './model-settings.mjs';
import {agentSteps,agent,gptImageConfig,stepConfig} from './factory-providers.mjs';

const ready={includedCodexQuota:true,gptImageLicenseEvidence:'x',localImageWorkflowAudited:true,cutoutWorkflow:'a',backgroundWorkflow:'b',agentProvider:'claude',claudeModel:'claude-opus-5-6',imageProvider:'gpt'};
const box=(t,config)=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'models-')),file=path.join(root,'studio/factory.local.json');
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 fs.mkdirSync(path.dirname(file));fs.writeFileSync(file,JSON.stringify(config),{mode:0o600});
 return {root,read:()=>JSON.parse(fs.readFileSync(file,'utf8')),mode:()=>fs.statSync(file).mode&0o777};
};
// A fixed Codex list, so these tests do not depend on this computer's account.
const catalog={model:'gpt-small',effort:'xhigh',models:[{id:'gpt-big',label:'GPT-Big',efforts:['low','high','ultra'],usual:'low'},{id:'gpt-small',label:'GPT-Small',efforts:['low','medium'],usual:'medium'}]};
const save=(root,input)=>saveModelSettings(root,input,catalog);
const values=x=>Object.fromEntries(Object.entries(x).map(([k,v])=>[k,v.value]));
test('each step keeps its own model and nothing else changes',t=>{
 const b=box(t,{...ready,whisperModelPath:'/w'});
 save(b.root,{step:'research',value:'claude:claude-sonnet-5-6',whisperModelPath:'/other'});
 save(b.root,{step:'director',value:'codex'});
 const view=save(b.root,{step:'artwork',value:'comfyui'});
 assert.deepEqual(values(view),{research:'claude:claude-sonnet-5-6',script:'claude:claude-opus-5-6',artwork:'comfyui',director:'codex'});
 const c=b.read();
 assert.deepEqual(c,{...ready,whisperModelPath:'/w',imageProvider:'comfyui',stepModels:{research:'claude:claude-sonnet-5-6',director:'codex'}});
 assert.equal(b.mode(),0o600);
 // The Factory reads the same choices.
 assert.equal(stepConfig(c,'research').claudeModel,'claude-sonnet-5-6');
 assert.equal(stepConfig(c,'script').claudeModel,'claude-opus-5-6');
 assert.equal(stepConfig(c,'director').agentProvider,'codex');
});
test('unknown or unready choices are refused and nothing is written',t=>{
 const config={agentProvider:'claude',imageProvider:'gpt'},b=box(t,config);
 for(const input of [null,{},{step:'constructor',value:'codex'},{step:'render',value:'codex'},{step:'script',value:'claude:claude-fable-5-2'},{step:'script',value:'codex'},{step:'artwork',value:'comfyui'},{step:'artwork',value:'claude:claude-opus-5-6'}])
  assert.throws(()=>save(b.root,input),/danh sách|chưa/);
 assert.deepEqual(b.read(),config);
});
test('defaults match the Factory and hand-set models stay selectable',()=>{
 assert.deepEqual(values(modelSettings({})),{research:'codex',script:'codex',artwork:'comfyui',director:'codex'});
 const view=modelSettings({...ready,stepModels:{script:'claude:claude-custom-1',director:'typo'}});
 assert.ok(view.script.options.some(x=>x.value==='claude:claude-custom-1'));
 assert.equal(view.director.value,'');
 assert.throws(()=>stepConfig({stepModels:{director:'typo'}},'director'),/stepModels\.director/);
 assert.throws(()=>stepConfig({},'voice'),/Unknown AI step/);
});
test('every AI call in the pipeline names its step',()=>{
 const read=n=>fs.readFileSync(new URL(n,import.meta.url),'utf8'),source=read('factory.mjs')+read('v3-research-worker.mjs');
 const calls=(source.match(/(?<![\w.])agent\(/g)??[]).length,named=[...source.matchAll(/stepConfig\([^']*?'(\w+)'\)/g)].map(m=>m[1]);
 assert.equal(named.length,calls);assert.deepEqual([...new Set(named)].sort(),[...agentSteps].sort());
});
test('a step can pick its GPT model and its reasoning level',t=>{
 const b=box(t,ready);
 let view=save(b.root,{step:'script',value:'codex:gpt-big'});
 assert.deepEqual(view.script.options.find(o=>o.value==='codex:gpt-big').efforts,['low','high','ultra']);
 view=save(b.root,{step:'script',effort:'ultra'});assert.equal(view.script.effort,'ultra');
 save(b.root,{step:'research',effort:'high'});
 save(b.root,{step:'artwork',value:'gpt:gpt-big',effort:'low'});
 let c=b.read();
 assert.deepEqual([stepConfig(c,'script').codexModel,stepConfig(c,'script').effort],['gpt-big','ultra']);
 assert.deepEqual([stepConfig(c,'research').claudeModel,stepConfig(c,'research').effort],['claude-opus-5-6','high']);
 assert.equal(stepConfig(c,'director').effort,undefined);
 assert.deepEqual([c.imageProvider,gptImageConfig(c).codexModel,gptImageConfig(c).effort],['gpt','gpt-big','low']);
 // A level the new model does not have goes back to the default.
 assert.equal(save(b.root,{step:'script',value:'claude:claude-opus-5-6'}).script.effort,'');
 assert.equal(save(b.root,{step:'research',effort:''}).research.effort,'');
 save(b.root,{step:'artwork',value:'comfyui'});c=b.read();
 assert.equal(c.gptImageModel,undefined);assert.deepEqual(c.stepEfforts,{});
});
test('a level the chosen model lacks is refused, on screen and by hand',t=>{
 const b=box(t,ready);
 for(const input of [{step:'script'},{step:'script',effort:'ultra'},{step:'script',effort:'extreme'},{step:'script',value:'codex:gpt-small',effort:'high'},{step:'script',value:'codex:gpt-unknown'}])assert.throws(()=>save(b.root,input),/danh sách/);
 assert.deepEqual(b.read(),ready);
 assert.throws(()=>stepConfig({...ready,stepEfforts:{script:'ultra'}},'script'),/no ultra/);
 assert.throws(()=>stepConfig({stepEfforts:{script:'x" y'}},'script'),/stepEfforts\.script/);
 assert.throws(()=>stepConfig({stepModels:{script:'codex:gpt"x'}},'script'),/stepModels\.script/);
 assert.throws(()=>gptImageConfig({gptImageModel:'x"y'}),/gptImageModel/);
});
test('the Codex list comes from disk and a missing list leaves only its default',t=>{
 const home=fs.mkdtempSync(path.join(os.tmpdir(),'codex-'));t.after(()=>fs.rmSync(home,{recursive:true,force:true}));
 assert.deepEqual(codexCatalog(home),{models:[],model:null,effort:null});
 assert.equal(modelSettings(ready,codexCatalog(home)).script.options.filter(o=>o.value.startsWith('codex')).length,1);
 const level=effort=>({effort});
 fs.writeFileSync(path.join(home,'models_cache.json'),JSON.stringify({models:[{slug:'gpt-a',display_name:'A',visibility:'list',default_reasoning_level:'low',supported_reasoning_levels:['high','low','odd'].map(level)},{slug:'gpt-b',visibility:'hide'}]}));
 fs.writeFileSync(path.join(home,'config.toml'),'model = "gpt-a"\n[profiles.x]\nmodel_reasoning_effort = "max"\n');
 assert.deepEqual(codexCatalog(home),{models:[{id:'gpt-a',label:'A',efforts:['low','high'],usual:'low'}],model:'gpt-a',effort:null});
});
test('the choice reaches the command that runs',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cli-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const tool=(name,body)=>{const f=path.join(dir,name);fs.writeFileSync(f,'#!'+process.execPath+'\nconst fs=require("fs"),a=process.argv.slice(2);'+body,{mode:0o755});return f};
 const log=path.join(dir,'args.json'),keep='fs.writeFileSync('+JSON.stringify(log)+',JSON.stringify(a));';
 // The real state of the allowances must not choose the AI here.
 const c={...ready,aiBackup:false,
  codexPath:tool('codex','if(a[0]==="login"){console.log("Logged in using ChatGPT");process.exit()}'+keep+'fs.writeFileSync(a[a.indexOf("--output-last-message")+1],"{}")'),
  claudePath:tool('claude','if(a[0]==="auth"){console.log(JSON.stringify({loggedIn:true,authMethod:"claude.ai"}));process.exit()}'+keep+'console.log(JSON.stringify({type:"result",result:"{}",modelUsage:{[a[a.indexOf("--model")+1]]:{}}}))')};
 const sent=choice=>{agent('x',stepConfig({...c,...choice},'script'),path.join(dir,'trace.json'),{requireSearch:false});return JSON.parse(fs.readFileSync(log)).join(' ')};
 const gpt=sent({stepModels:{script:'codex:gpt-big'},stepEfforts:{script:'high'}});
 assert.match(gpt,/-c model="gpt-big" -c model_reasoning_effort="high" .*exec/);
 assert.doesNotMatch(sent({stepModels:{script:'codex'}}),/ model=|reasoning/);
 assert.match(sent({stepEfforts:{script:'max'}}),/--model claude-opus-5-6 --effort max/);
 assert.doesNotMatch(sent({}),/--effort/);
});
test('GPT levels are named as in Codex, Claude levels stay as they are',async()=>{
 const {effortName}=await import('./web/board.js'),names=value=>['low','medium','high','xhigh','max','ultra'].map(x=>effortName({value},x));
 const codex=['Light','Medium','High','Extra High','Max','Ultra'];
 for(const value of ['codex','codex:gpt-6.3-astra','gpt','gpt:gpt-6-sol'])assert.deepEqual(names(value),codex);
 assert.equal(effortName({value:'claude:claude-opus-5-6'},'xhigh'),'xhigh');
 assert.equal(effortName({value:'codex'},'new-level'),'new-level');
});
