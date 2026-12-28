import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {alarm,askLimits,cheaper,choices,episodeWork,forecast,learn,limitDesk,newWork,units,verdict} from './ai-forecast.mjs';
import {ledgerOf,noteUsage,readLedger,stepOf,threadUsage} from './ai-usage.mjs';
import {usageRow} from './web/board.js';

const box=t=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'usage-'));t.after(()=>fs.rmSync(d,{recursive:true,force:true}));return d};
const gpt=(model,effort)=>({provider:'codex',model,effort}),astra=gpt('gpt-6.3-astra','high'),luna=gpt('gpt-6-luna','max'),picked={research:luna,script:astra,artwork:luna,director:astra},none={norms:{},scale:{}};
const near=(a,b)=>assert.ok(Math.abs(a-b)<.01,a+' is not '+b);

test('Every answer leaves one line with its step, its tokens and the state of the allowance',t=>{
 const root=box(t),home=path.join(root,'home'),thread='01a2bad0-e4fa-7eb2-8060-9ed7c00959a6',d=new Date(),day=path.join(home,'sessions',String(d.getFullYear()),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')),f=path.join(root,'projects/AUTO-V3-1/factory');
 fs.mkdirSync(day,{recursive:true});fs.mkdirSync(path.join(f,'acting'),{recursive:true});
 const line=payload=>JSON.stringify({timestamp:'x',type:'event_msg',payload})+'\n',count=(n,used)=>line({type:'token_count',info:{total_token_usage:{input_tokens:n,cached_input_tokens:n/2,output_tokens:10}},rate_limits:{primary:{used_percent:used,resets_at:7},secondary:{used_percent:3}}});
 fs.writeFileSync(path.join(day,'rollout-x-'+thread+'.jsonl'),JSON.stringify({type:'turn_context',payload:{model:'gpt-a',effort:'high'}})+'\n'+count(100,4)+'broken\n'+count(300,5));
 assert.deepEqual(threadUsage(home,thread),{model:'gpt-a',effort:'high',input:300,cached:150,output:10,five:5,week:3,resets:7});assert.equal(threadUsage(home,'../../etc'),null);
 noteUsage(path.join(f,'acting/acting-SC04-fix-1-trace.json'),{provider:'codex',home,thread});noteUsage(path.join(root,'elsewhere/trace.json'),{provider:'codex',home,thread});noteUsage(path.join(f,'x-trace.json'),{provider:'codex',home,thread:'unknown'});
 const [one,...more]=readLedger(path.join(f,'ai-usage.jsonl'));assert.equal(more.length,0);assert.deepEqual([one.step,one.scene,one.account,one.input,one.five],['director','SC04','home',300,5]);
 const at=p=>stepOf('/r/studio/projects/AUTO-V3-1/'+p);assert.deepEqual(['factory/research-v3/news-trace.json','factory/writing/outline-trace.json','factory/story-repair-trace.json','factory/repair-trace-1.json','assets/bg-1.png'].map(at),['research','script','script','director','artwork']);
 assert.equal(ledgerOf('/tmp/other'),null);
});
test('The forecast adds up what is still to do and follows the model and the account',()=>{
 near(units({input:1000,cached:500,output:100}),1.05);
 const work={research:0,script:0,artwork:0,director:4},f=forecast(work,picked,none);near(f.five,4*150*.08);assert.equal(f.rows[3].five,f.five);assert.equal(f.complete,true);
 near(forecast(work,picked,{norms:{},scale:{b:.5}},'b').five,f.five/2);assert.equal(forecast(work,picked,{norms:{},scale:{b:.5}},'b').rough,false);
 assert.equal(forecast(work,{...picked,director:gpt('gpt-6.3-astra','low')},none).rough,true);
 const claude=forecast(work,{...picked,director:{provider:'claude',model:'claude-opus-5-6'}},none);assert.equal(claude.complete,false);assert.equal(claude.five,0);
 assert.equal(cheaper(work,picked,none,'main').model,'gpt-6-luna');assert.ok(forecast(newWork(15),picked,none).five>forecast(newWork(5),picked,none).five);
});
test('It says whether the allowance lasts and where it ends',()=>{
 const limits=(five,week=0)=>({five:{used:five},week:{used:week}}),work={research:0,script:5,artwork:0,director:2},f=forecast(work,picked,none); // 15.2 and 24
 assert.deepEqual([verdict(f,limits(0)).level,verdict(f,limits(55)).level,verdict(f,limits(70)).level,verdict(f,limits(0,99)).level],['ok','tight','short','week']);
 assert.equal(verdict(f,limits(90)).stop,'script');assert.equal(verdict(f,limits(70)).stop,'director');assert.equal(verdict(f,null),null);
});
test('Costs and the size of an account are learned from finished work',()=>{
 const e=(step,model,effort,scene,five,i)=>({at:'2026-12-28T0'+i,step,scene,provider:'codex',account:'b',model,effort,input:100000,cached:0,output:0,five,week:1,resets:600});
 const l=learn([{minutes:10,done:{script:true},entries:[1,2,3,4,5].map(i=>e('script','gpt-6.3-astra','high',null,i*4,i))}]);
 near(l.norms.script['gpt-6.3-astra high'],50);near(l.scale.b,16/32);
 const scenes=['SC01','SC02','SC03','SC04','SC04'].map((s,i)=>e('director','gpt-6-luna','high',s,0,i));near(learn([{minutes:10,done:{},entries:scenes}]).norms.director['gpt-6-luna high'],125);
 assert.equal(learn([{minutes:10,done:{},entries:scenes.slice(0,2)}]).norms.director,undefined);
});
test('What is left of an episode is read from its files',t=>{
 const d=path.join(box(t),'AUTO-V3-1'),f=path.join(d,'factory'),put=(n,v)=>{fs.mkdirSync(path.dirname(path.join(f,n)),{recursive:true});fs.writeFileSync(path.join(f,n),JSON.stringify(v))};
 put('request.json',{minutes:10});assert.deepEqual(episodeWork(d).work,newWork(10));
 put('evidence.json',{});put('draft.json',{scenes:[1,2,3],assets:[1,2]});assert.deepEqual(episodeWork(d).work,{research:0,script:0,artwork:2,director:3});
 put('alignment.json',{});put('checkpoints/acting-SC01.json',{});assert.deepEqual(episodeWork(d).work,{research:0,script:0,artwork:0,director:2});
 put('review.json',{});assert.deepEqual(episodeWork(d).work,{research:0,script:0,artwork:0,director:0});
});
test('Codex is asked how much is left, at most once a minute for an account',async t=>{
 const root=box(t),program=path.join(root,'codex');
 fs.writeFileSync(program,`#!/usr/bin/env node
require('readline').createInterface({input:process.stdin}).on('line',l=>{const j=JSON.parse(l);if(j.id===1)console.log('{"id":1,"result":{}}');if(j.id===2)console.log(JSON.stringify({id:2,result:{rateLimits:{primary:{usedPercent:43,windowDurationMins:300,resetsAt:9},secondary:{usedPercent:7,windowDurationMins:10080,resetsAt:10}}}}))});`,{mode:0o755});
 assert.deepEqual(await askLimits({codexPath:program}),{five:{used:43,back:9000},week:{used:7,back:10000}});
 let now=0,asked=0,home='a',bad=false;const desk=limitDesk({config:()=>({codexHome:home}),now:()=>now,ask:async()=>{asked++;if(bad)throw Error('offline');return {five:{used:asked},week:{used:0}}}});
 await desk.refresh();await desk.refresh();assert.equal(asked,1);now=61000;await desk.refresh();assert.equal(desk.state().five.used,2);
 bad=true;now=130000;assert.equal((await desk.refresh()).error,'offline');assert.equal(desk.state().five.used,2);home='b';assert.equal(desk.state(),null);
});
test('The alarm rings once at 80 and once at 95 percent in each window',()=>{
 const ring=alarm(),at=(used,back=6e5)=>ring({account:'a',five:{used,back},week:{used:1,back:1}})?.level??null;
 assert.deepEqual([at(50),at(81),at(85),at(96),at(99),at(82),at(83,9e6)],[null,80,null,95,null,null,80]);assert.equal(ring(null),null);
});
test('The board shows what is left, the forecast and what to do about it',()=>{
 const limits={five:{used:70,back:null},week:{used:8,back:null}},work={research:0,script:0,artwork:0,director:4},f=forecast(work,picked,none),u={limits,spent:{calls:2,tokens:5200000},...f,verdict:verdict(f,limits),cheaper:cheaper(work,picked,none,'main')};
 const text=usageRow(u,{active:true}).replace(/<[^>]+>/g,'');assert.match(text,/còn 30%/);assert.match(text,/5,2 triệu token/);assert.match(text,/khoảng 48%/);assert.match(text,/dự kiến hết ở bước Đạo diễn/);assert.match(text,/gpt-6-luna mức High/);
 assert.equal(usageRow(undefined),'');assert.match(usageRow({...u,limits:null,verdict:null}),/Chưa đọc được/);assert.doesNotMatch(usageRow({...u,verdict:{...u.verdict,level:'ok'},limits:{...limits,five:{used:10}}}),/rb-alert/);
});
