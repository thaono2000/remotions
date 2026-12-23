import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {repairable,parseAnswer,agentReady} from './factory-providers.mjs';

const scripted=answers=>{const prompts=[];return {prompts,ask:text=>{prompts.push(text);return answers[prompts.length-1]}}};

test('invalid JSON is returned to the writer with its error',()=>{
 const s=scripted(['{"a":[1}','{"a":[1]}']);
 assert.deepEqual(repairable(s.ask,'RULES'),{a:[1]});
 assert.equal(s.prompts.length,2);
 assert.match(s.prompts[1],/\{"a":\[1\}/);assert.match(s.prompts[1],/RULES/);
});
test('a failed check is repaired but never bypassed',()=>{
 const check=x=>{if(x.a!==2)throw Error('a must be 2')};
 const good=scripted(['{"a":1}','{"a":2}']);
 assert.deepEqual(repairable(good.ask,'RULES',check),{a:2});assert.match(good.prompts[1],/a must be 2/);
 const bad=scripted(['{"a":1}','{"a":1}','{"a":1}','{"a":2}']);
 assert.throws(()=>repairable(bad.ask,'RULES',check),/a must be 2/);
 assert.equal(bad.prompts.length,3);
});
test('one dropped bracket is restored locally, an ambiguous one is not',()=>{
 const beat=id=>({id,motion:{actions:[{kind:'pose'}]}}),story={title:'T ]}',scenes:[{id:'SC01',groups:[{id:'G01',beats:[beat('B01'),beat('B02')]}]},{id:'SC02',groups:[{id:'G02',beats:[beat('B03')]}]}]},text=JSON.stringify(story);
 const at=text.indexOf(',{"id":"SC02"');
 assert.deepEqual(parseAnswer(text.slice(0,at-1)+text.slice(at)),story);
 assert.deepEqual(parseAnswer('```json\n'+text+'\n```'),story);
 assert.throws(()=>parseAnswer('{"a":[1}'));
 assert.throws(()=>parseAnswer(text.slice(0,at-20)));
});
test('broken JSON does not use up the content repairs; advisory limits do not stop a job',()=>{
 const check=x=>{if(x.a!==2)throw Error('a must be 2')};
 const mixed=scripted(['{','{','{"a":1}','{"a":1}','{"a":2}']);
 assert.deepEqual(repairable(mixed.ask,'RULES',check),{a:2});
 const soft=scripted(['{"a":1}','{"a":1}','{"a":1}']);
 assert.deepEqual(repairable(soft.ask,'RULES',()=>{throw Object.assign(Error('too still'),{advisory:true})}),{a:1});
 assert.equal(soft.prompts.length,3);
});
test('Claude is accepted only with a claude.ai login, never an API key',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'studio-claude-')),cli=(name,status)=>{const f=path.join(tmp,name);fs.writeFileSync(f,'#!/bin/sh\necho \''+JSON.stringify(status)+'\'\n',{mode:0o755});return f};
 try{
  const good=cli('good',{loggedIn:true,authMethod:'claude.ai'}),key=cli('key',{loggedIn:true,authMethod:'api_key'}),out=cli('out',{loggedIn:false});
  assert.equal(agentReady({agentProvider:'claude',claudePath:good}),good);
  for(const claudePath of [key,out])assert.throws(()=>agentReady({agentProvider:'claude',claudePath}),/claude\.ai login/);
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});
test('fields swallowed by an unclosed motion go back to the writer',()=>{
 const text='{"scenes":[{"id":"SC01","groups":[{"id":"G01","beats":[{"id":"B01","motion":{"template":"news","actions":[],"title":"PASSED"},{"id":"B02","motion":{"template":"news","actions":[]}}]}]}]}';
 assert.throws(()=>parseAnswer(text));
});
test('an answer with only an advisory problem is kept when later repairs are worse',()=>{
 const check=x=>{if(x.a===1)throw Object.assign(Error('too still'),{advisory:true});throw Error('broken')};
 assert.deepEqual(repairable(scripted(['{"a":1}','{"a":3}','{"a":3}']).ask,'RULES',check),{a:1});
 assert.deepEqual(repairable(scripted(['{"a":1}','{','{','{']).ask,'RULES',check),{a:1});
 let n=0;assert.deepEqual(repairable(()=>{if(n++)throw Error('allowance used up');return '{"a":1}'},'RULES',check),{a:1});
 assert.throws(()=>agentReady({agentProvider:'claude',claudeModel:'opus'}),/full model ID/);
});
