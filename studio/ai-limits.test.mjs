import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {activeLimits,backAt,clearLimits,limitReached,withBackup} from './ai-limits.mjs';
import {stepConfig} from './factory-providers.mjs';

const at=new Date(2026,11,28,10,0).getTime();
const gone={codex:"Codex failed or quota exhausted. No paid fallback. You've hit your usage limit. Try again at 4:05 PM.",claude:"Claude failed or its allowance is used up. You've hit your session limit · resets 3:40pm (Asia/Saigon)"};
const config=stepConfig({stepModels:{director:'codex:gpt-6-luna'},stepEfforts:{director:'max'}},'director');
const setup=()=>{
 const file=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'limits-')),'limits.json'),s={asked:[],out:[],now:at};
 s.ask=(c=config)=>withBackup(c,x=>{const ai=x.agentProvider==='claude'?'claude':'codex';s.asked.push(ai);if(s.fail?.[ai])throw Error(s.fail[ai]);if(s.out.includes(ai))throw Error(gone[ai]);return ai},{file,now:()=>s.now});
 return Object.assign(s,{file});
};
test('A used-up allowance is recognised with the time at which it returns',()=>{
 for(const m of Object.values(gone))assert.equal(limitReached(Error(m)),true);
 assert.equal(limitReached(Error('GPT image failed or the ChatGPT allowance is used up. No paid fallback. You\'ve hit your usage limit. Try again at 4:05 PM.')),true);
 for(const m of ['Codex failed or quota exhausted. No paid fallback. Your workspace is out of credits. Add credits to continue.','GPT must return exactly one PNG for gate_closed, got 0. The image generator hit its usage limit, so no image was made.'])assert.equal(limitReached(Error(m)),true);
 assert.equal(limitReached(Error('GPT must return exactly one PNG for gate_closed, got 2. ')),false);
 assert.equal(limitReached(Error('Claude failed or its allowance is used up. Connection closed')),false);
 assert.equal(backAt(gone.codex,at),new Date(2026,11,28,16,5).getTime());
 assert.equal(backAt('file:///x.mjs:3 throw\nError: '+gone.claude+'\n    at async run (file:///x.mjs:9)',at),new Date(2026,11,28,15,40).getTime());
 assert.equal(backAt('Something else',at),null);
});
test('The other AI answers while the allowance is used up, and the chosen one again afterwards',()=>{
 const s=setup();s.out=['codex'];assert.equal(s.ask(),'claude');assert.deepEqual(s.asked,['codex','claude']);
 s.asked=[];assert.equal(s.ask(),'claude');assert.deepEqual(s.asked,['claude'],'the used-up AI is not asked again');
 s.out=[];s.now=new Date(2026,11,28,16,6).getTime();assert.equal(s.ask(),'codex');
});
test('It works in both directions',()=>{const s=setup();s.out=['claude'];assert.equal(s.ask(stepConfig({stepModels:{script:'claude:claude-opus-5-6'}},'script')),'codex')});
test('When both are used up the message names the one that returns first',()=>{
 const s=setup();s.out=['codex','claude'];assert.throws(()=>s.ask(),/3:40pm/);s.asked=[];assert.throws(()=>s.ask(),/3:40pm/);assert.deepEqual(s.asked,[]);
 clearLimits(s.file);s.out=[];assert.equal(s.ask(),'codex','after clearing, the chosen AI is asked at once');
});
test('Only a used-up allowance changes the AI',()=>{
 const s=setup();s.fail={codex:'Codex failed or quota exhausted. No paid fallback. Connection closed'};assert.throws(()=>s.ask(),/Connection closed/);assert.deepEqual(s.asked,['codex']);
});
test('Without a login for the other AI the first problem stands',()=>{
 const s=setup();s.out=['codex'];s.fail={claude:'Claude must use an existing claude.ai login, not an API key'};assert.throws(()=>s.ask(),/4:05 PM/);
});
test('Switched off, the job stops as before',()=>{
 const s=setup();s.out=['codex'];assert.throws(()=>s.ask(stepConfig({aiBackup:false,stepModels:{director:'codex'}},'director')),/4:05 PM/);assert.deepEqual(s.asked,['codex']);assert.deepEqual(activeLimits(s.file,at),{});
});
test('The backup thinks at most at the high level and never has a backup of its own',()=>{
 assert.deepEqual([config.backup.agentProvider,config.backup.effort,config.backup.backup],['claude','high',undefined]);
 assert.equal(stepConfig({stepModels:{script:'claude:claude-opus-5-6'},codexModel:'gpt-old'},'script').backup.codexModel,undefined);
});
test('An allowance without a time is asked again after half an hour, a far one after six hours',()=>{
 const s=setup();s.fail={codex:"Codex failed or quota exhausted. No paid fallback. You've hit your usage limit."};s.ask();assert.equal(activeLimits(s.file,at).codex.until,at+1800000);
 const t=setup();t.fail={codex:"Codex failed or quota exhausted. No paid fallback. You've hit your usage limit. Try again at Jan 2nd, 2027 9:05 AM."};t.ask();assert.equal(activeLimits(t.file,at).codex.until,at+6*3600000);
});
