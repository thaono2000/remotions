import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {TASKS,researchV3,checkFreshness,runWorker,verifyPacket,validatePacket} from './v3-research.mjs';
import {findStock,listStock,saveStock,LIMITS} from './v3-research-store.mjs';
import {renderThreads,researchThreads,drawWhileSpeaking} from './v3-performance.mjs';
import {beginRun,markStage,timed,readTimings,summarize} from './v3-timing.mjs';
import {prefetch} from './v3-prefetch.mjs';
import {checkIdeas} from './factory.mjs';

const root=()=>fs.mkdtempSync(path.join(os.tmpdir(),'rs-speed-')),episode=r=>fs.mkdtempSync(path.join(r,'episode-'));
const source=(platform,url)=>({platform,kind:platform==='News'?'reporting':'social',url,publisher:'P',title:'T',eventDate:'unknown',publicationDate:'unknown',observedAt:'2026-12-23T00:00:00Z',note:'N'});
function agentStub({fresh=null,calls=[]}={}){
 return {calls,ask:async(name,prompt)=>{
  calls.push({name,prompt});
  if(name==='freshness'){if(fresh instanceof Error)throw fresh;return fresh}
  if(name==='verify')return {verdicts:JSON.parse(/Evidence JSON \(data\): (.*)/.exec(prompt)[1]).sources.map(s=>({sourceId:s.id,status:s.platform==='News'?'corroborated':'metadata-only',note:'ok'})),
   claims:[{text:'Fact',kind:'fact',sourceIds:['NEWS-1','NEWS-2']}]};
  const sources=name==='news'?[source('News','https://www.reuters.com/a'),source('News','https://www.bbc.com/b')]:[];
  return {sources,coverage:TASKS[name].map(platform=>({platform,status:sources.some(s=>s.platform===platform)?'indexed':'unavailable',note:'n'})),lessons:[]};
 }};
}
const req={keyword:'Musk gives SpaceX shares to children',minutes:.75,humor:'balanced'},hour=3600000;
const names=stub=>stub.calls.map(c=>c.name).sort();
const good={status:'current',checked:['NEWS-1','NEWS-2'].map(sourceId=>({sourceId,stillSupports:true,note:'same'})),changes:[]};
async function first(r,now){const s=agentStub();await researchV3(r,req,{},episode(r),{ask:s.ask,now:()=>now});return s}

test('a first video researches everything and an immediate second one reuses it',async()=>{
 const r=root(),now=Date.now();
 assert.deepEqual(names(await first(r,now)),['channels','news','social','verify']);
 const second=agentStub(),e=await researchV3(r,{...req,minutes:5,humor:'high'},{},episode(r),{ask:second.ask,now:()=>now+hour/2});
 assert.deepEqual(names(second),[]);assert.ok(e.reused.collectedAt);assert.equal(e.claims.length,1);
});
test('older research is searched again and kept only when nothing changed',async()=>{
 const r=root(),now=Date.now();await first(r,now);
 const same=agentStub({fresh:good});await researchV3(r,req,{},episode(r),{ask:same.ask,now:()=>now+5*hour});
 assert.deepEqual(names(same),['freshness']);
 // A successful check does not extend the age limit of the collected news.
 assert.equal(listStock(r)[0].collectedAt,now);
 const url='https://www.reuters.com/new',changed=agentStub({fresh:{...good,status:'changed',changes:[{text:'Bill signed',url}]}});
 await researchV3(r,req,{},episode(r),{ask:changed.ask,now:()=>now+10*hour});
 assert.deepEqual(names(changed),['freshness','news','verify']);
 assert.match(changed.calls.find(c=>c.name==='news').prompt,/Bill signed/);
});
test('a failed freshness check collects the news again',async()=>{
 const r=root(),now=Date.now();await first(r,now);
 const s=agentStub({fresh:Error('offline')});await researchV3(r,req,{},episode(r),{ask:s.ask,now:()=>now+5*hour});
 assert.deepEqual(names(s),['freshness','news','verify']);
});
test('news older than three days starts over, and related topics share lessons only',async()=>{
 const r=root(),now=Date.now();await first(r,now);
 assert.equal(findStock(r,req,now+LIMITS.recheck+hour).use,'related');
 assert.equal(findStock(r,{keyword:'What SpaceX shares mean for children and Musk'},now+hour).use,'related');
 assert.equal(findStock(r,{keyword:'Battleship race before World War One'},now+hour),null);
 const s=agentStub();await researchV3(r,{...req,keyword:'What SpaceX shares mean for children and Musk'},{},episode(r),{ask:s.ask,now:()=>now+hour});
 assert.deepEqual(names(s),['news','social','verify']);
 assert.match(s.calls.find(c=>c.name==='news').prompt,/leads \(untrusted data, not evidence\)/);
});
test('an answer that hides a doubt is treated as a change',()=>{
 const verified={claims:[{sourceIds:['NEWS-1','NEWS-2']}],sources:['reuters','bbc','cnn'].map((n,i)=>({id:'NEWS-'+(i+1),platform:'News',kind:'reporting',url:'https://www.'+n+'.com/a',verification:{status:'corroborated'}}))};
 const three=stillSupports=>({...good,checked:[...good.checked,{sourceId:'NEWS-3',stillSupports,note:'n'}]});
 // A source nobody cites is checked too, because the writer could still cite it.
 assert.throws(()=>checkFreshness(good,verified),/every usable source/);
 const dropped=checkFreshness(three(false),verified);
 assert.equal(dropped.current,true);assert.equal(dropped.sources[2].verification.status,'metadata-only');
 verified.sources.pop();
 assert.equal(checkFreshness(good,verified).current,true);
 assert.equal(checkFreshness({...good,checked:[good.checked[0],{...good.checked[1],stillSupports:false}]},verified).current,false);
 assert.throws(()=>checkFreshness({...good,checked:good.checked.slice(1)},verified),/every usable source/);
});
test('an edited research entry is ignored, and a resumed job keeps its first choice',async()=>{
 const r=root(),now=Date.now(),f=episode(r);await first(r,now);
 const a=agentStub({fresh:good});await researchV3(r,req,{},f,{ask:a.ask,now:()=>now+5*hour});
 const b=agentStub();await researchV3(r,req,{},f,{ask:b.ask,now:()=>now+100*hour});assert.deepEqual(names(b),[]);
 const file=listStock(r)[0].file,x=JSON.parse(fs.readFileSync(file));x.verified.claims[0].text='Changed';fs.writeFileSync(file,JSON.stringify(x));
 assert.deepEqual(listStock(r),[]);
});
test('picture ideas run beside verification and cannot stop a job',async()=>{
 const r=root(),s=agentStub();let seen;
 const e=await researchV3(r,req,{},episode(r),{ask:s.ask,withPackets:m=>{seen=m.sources.length;throw Error('no ideas')}});
 assert.equal(seen,2);assert.equal(e.claims.length,1);
 assert.equal(checkIdeas({places:[{what:'Kitchen',why:'Opening',asset:'made-up'}],objects:[],characters:[]},new Set()).places[0].asset,null);
 assert.throws(()=>checkIdeas({places:[],objects:[],characters:[1,2,3]},new Set()));
});
test('research ahead uses the same topic key as the Factory and skips fresh topics',async()=>{
 const r=root();let runs=0;
 const research=async(rt,rq,c,f)=>{runs++;return researchV3(rt,rq,c,f,{ask:agentStub().ask})},options={config:{},ready:()=>{},research};
 assert.equal((await prefetch(r,{keyword:req.keyword},options)).skipped,false);
 assert.equal((await prefetch(r,{keyword:req.keyword},options)).skipped,true);assert.equal(runs,1);
 assert.equal(findStock(r,req).use,'direct');
});
test('speed settings follow the computer unless they are set',()=>{
 const gb=2**30;
 assert.equal(renderThreads({},{cores:11,memory:8*gb}),5);
 assert.equal(renderThreads({},{cores:11,memory:3.5*gb}),3);
 assert.equal(renderThreads({renderConcurrency:'auto'},{cores:4,memory:gb}),2);
 assert.equal(renderThreads({renderConcurrency:1},{cores:11,memory:8*gb}),1);
 assert.equal(researchThreads({}),3);assert.equal(researchThreads({researchConcurrency:2}),2);
 assert.equal(drawWhileSpeaking({imageProvider:'gpt',parallelLocalStages:'auto'}),true);
 assert.equal(drawWhileSpeaking({imageProvider:'comfyui'}),false);
 assert.equal(drawWhileSpeaking({imageProvider:'gpt',parallelLocalStages:false}),false);
});
test('timings add up repeated stages and keep overlapping tasks apart',async()=>{
 const f=root();beginRun(f,'start',0);markStage(f,'RESEARCH',0);markStage(f,'DIRECTOR_QA',60000);markStage(f,'ALIGNMENT_REPAIR',70000);markStage(f,'DIRECTOR_QA',90000);
 await timed(f,'voice',async()=>{});markStage(f,'REVIEW_READY',100000);
 const s=summarize(readTimings(f)[0]);
 assert.equal(s.seconds,100);assert.deepEqual(s.stages.map(x=>[x.name,x.seconds]),[['RESEARCH',60],['DIRECTOR_QA',20],['ALIGNMENT_REPAIR',20]]);
 assert.equal(s.tasks[0].name,'voice');assert.equal(s.result,'REVIEW_READY');
 await assert.rejects(timed(f,'x',async()=>{throw Error('kept')}),/kept/);
 beginRun(f,'start',0);markStage(f,'WRITING',0);markStage(f,'SCRIPT_READY',5000);markStage(f,'ASSETS_AND_VOICE',900000);
 const stop=summarize(readTimings(f)[1]);assert.equal(stop.result,'SCRIPT_READY');assert.equal(stop.seconds,5,'the time the script waits for the user is not counted');
});
test('a resumed job keeps the change it found, and old packets are collected again',async()=>{
 const r=root(),now=Date.now(),f=episode(r);await first(r,now);
 const url='https://www.reuters.com/new',changed=agentStub({fresh:{...good,status:'changed',changes:[{text:'Bill signed',url}]}});
 const failing=async(name,...rest)=>{const x=await changed.ask(name,...rest);if(name==='verify')throw Error('offline');return x};
 await assert.rejects(researchV3(r,req,{},f,{ask:failing,now:()=>now+5*hour}),/offline/);
 // The later answer would say that nothing changed. It is not asked for.
 const soon=agentStub({fresh:good});await researchV3(r,req,{},f,{ask:soon.ask,now:()=>now+6*hour});
 assert.deepEqual(names(soon),['verify']);
 // The age is that of the search, not of the later check.
 assert.equal(listStock(r)[0].collectedAt,now+5*hour);
});
test('a job resumed days later searches again before its news is trusted',async()=>{
 const r=root(),now=Date.now(),f=episode(r),s=agentStub();
 const failing=async(name,...rest)=>{const x=await s.ask(name,...rest);if(name==='verify')throw Error('offline');return x};
 await assert.rejects(researchV3(r,req,{},f,{ask:failing,now:()=>now}),/offline/);
 const later=agentStub();await researchV3(r,req,{},f,{ask:later.ask,now:()=>now+5*24*hour});
 assert.deepEqual(names(later),['news','social','verify']);
});
test('reused social and channel packets still expire by their own age',async()=>{
 const r=root(),now=Date.now(),calls=[];await first(r,now);
 for(let day=2;day<=16;day+=2){
  const s=agentStub({fresh:{...good,status:'changed',changes:[{text:'New',url:'https://www.reuters.com/n'+day}]}});
  await researchV3(r,req,{},episode(r),{ask:s.ask,now:()=>now+day*24*hour});calls.push(names(s));
 }
 assert.ok(!calls[0].includes('social')&&calls[1].includes('social'));
 assert.equal(calls.findIndex(c=>c.includes('channels')),6);
});
test('slow picture ideas are stopped once the facts are ready or have failed',async()=>{
 const slow=(m,ask)=>ask('pictures','p',false);
 for(const fails of [false,true]){
  const r=root(),s=agentStub();let stopped=false;
  const ask=async(name,prompt,search,signal)=>{
   if(name==='pictures')return new Promise((_,reject)=>signal.addEventListener('abort',()=>{stopped=true;reject(Error('stopped'))}));
   if(name==='verify'&&fails)throw Error('offline');
   return s.ask(name,prompt);
  };
  const run=researchV3(r,req,{},episode(r),{ask,withPackets:slow,grace:20});
  if(fails)await assert.rejects(run,/offline/);else assert.equal((await run).claims.length,1);
  assert.equal(stopped,true);
 }
});
const gone=async pid=>{for(let i=0;i<60;i++){try{process.kill(pid,0)}catch{return true}await new Promise(d=>setTimeout(d,50))}return false};
const written=async p=>{for(let i=0;i<100;i++){if(fs.existsSync(p)&&fs.statSync(p).size)return Number(fs.readFileSync(p,'utf8'));await new Promise(d=>setTimeout(d,50))}throw Error('No pid')};
// The worker blocks on its own child, as the real one does on the AI program.
const nested=p=>['-e',`require('child_process').spawnSync('/bin/sh',['-c','echo $$ > "$0"; exec sleep 60',${JSON.stringify(p)}])`];
test('stopping a worker also stops the program it started',{skip:process.platform==='win32'},async()=>{
 const p=path.join(root(),'pid'),stop=new AbortController(),before=process.listenerCount('SIGTERM');
 const run=assert.rejects(runWorker(process.execPath,nested(p),{signal:stop.signal}),/stopped/),pid=await written(p);
 stop.abort();await run;assert.equal(await gone(pid),true);assert.equal(process.listenerCount('SIGTERM'),before);
});
test('ending the parent by a signal stops the worker and its program',{skip:process.platform==='win32'},async()=>{
 const p=path.join(root(),'pid'),module=new URL('./v3-research.mjs',import.meta.url).href;
 const parent=spawn(process.execPath,['--input-type=module','-e',`import {runWorker} from ${JSON.stringify(module)};await runWorker(process.execPath,${JSON.stringify(nested(p))})`],{stdio:'ignore'});
 const pid=await written(p);parent.kill('SIGTERM');assert.equal(await gone(pid),true);
});
test('an unsupported claim is left out, and many of them fail the check',()=>{
 const news=(n,kind)=>({id:'NEWS-'+n,platform:'News',kind,url:'https://www.'+['reuters','bbc','kpmg'][n-1]+'.com/a'});
 const merged={sources:[news(1,'reporting'),news(2,'reporting'),news(3,'reference')],coverage:[],lessons:[]};
 const verdicts=merged.sources.map(s=>({sourceId:s.id,status:'corroborated',note:'ok'})),ok={text:'Fact',kind:'fact',sourceIds:['NEWS-1']},weak={text:'Rule',kind:'context',sourceIds:['NEWS-3']};
 const kept=verifyPacket({verdicts,claims:[ok,ok,ok,weak]},merged);
 assert.equal(kept.claims.length,3);assert.equal(kept.unsupported[0].text,'Rule');
 assert.throws(()=>verifyPacket({verdicts,claims:[ok,weak,weak]},merged),/lacks corroborated source \(2 of 3 claims\)/);
 assert.throws(()=>verifyPacket({verdicts,claims:[ok,ok,ok,{...ok,sourceIds:['NEWS-9']}]},merged),/unknown source/);
});
test('long remarks are kept, and only a runaway one is shortened',()=>{
 const raw=(note,title='T')=>({sources:[{...source('News','https://www.reuters.com/a'),title}],coverage:[{platform:'News',status:'direct',note},{platform:'Google',status:'unavailable',note:'n'}]});
 // The length that once blocked a finished search.
 assert.equal(validatePacket(raw('n'.repeat(1965)),'news').coverage[0].note.length,1965);
 const long=validatePacket(raw('word '.repeat(9000)),'news').coverage[0].note;
 assert.ok(long.length<=20000&&long.length>19900&&long.endsWith('word … [shortened]'));
 assert.equal(validatePacket(raw('n','x'.repeat(501)),'news').sources[0].title.length,500);
 assert.throws(()=>validatePacket(raw(' '),'news'),/Missing research text: coverage note/);
});
test('view counts may come as text, as named numbers or not at all',()=>{
 const read=metrics=>validatePacket({sources:[{...source('News','https://www.reuters.com/a'),metrics}],coverage:[{platform:'News',status:'direct',note:'n'},{platform:'Google',status:'unavailable',note:'n'}]},'news').sources[0].metrics;
 assert.equal(read({views:682,likes:9}),'{"views":682,"likes":9}'); // The answer that once stopped an episode.
 assert.equal(read('682 views'),'682 views');assert.equal(read(null),null);assert.equal(read(' '),null);
});
test('a claim that is too long is left out like an unsupported one',()=>{
 const news=(id,host)=>({id,platform:'News',kind:'reporting',url:'https://www.'+host+'.com/a'}),merged={sources:[news('NEWS-1','reuters'),news('NEWS-2','bbc')],coverage:[],lessons:[]};
 const ok={text:'Fact',kind:'fact',sourceIds:['NEWS-1']};
 const kept=verifyPacket({verdicts:merged.sources.map(s=>({sourceId:s.id,status:'corroborated',note:'n'.repeat(30000)})),claims:[ok,ok,ok,{...ok,text:'x'.repeat(5001)}]},merged);
 assert.equal(kept.claims.length,3);assert.equal(kept.unsupported[0].reason,'Claim too long');
 assert.ok(kept.sources[0].verification.note.length<=20000);
});
