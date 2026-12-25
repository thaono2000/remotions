import assert from 'node:assert/strict';
import {request} from './factory-core.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {addProgress,stepProgress} from './board-progress.mjs';
import {fingerprint,sceneKey,sceneCache,paintedBy} from './v3-cache.mjs';
import {boardSnapshot,recordStages,topicKeyword,trendingBrief} from './render-board.mjs';
const stages=[];
const part=recordStages(stages,'RESEARCH: Start\nREVI',1);
recordStages(stages,part+'EW_RENDER: Draft\nBLOCKED: no\n',2);
assert.deepEqual(stages.map(x=>x.stage),['RESEARCH','REVIEW_RENDER','BLOCKED']);
const id='AUTO-V3-board',started=new Date().toISOString(),worker={id,running:true,startedAt:started};
const job={episode:id,started,status:'running',log:'Verified scene cache hit S2\nRendering scene S1 @ 0.5x\nRendering scene S3 @ 0.5x\n'};
const groups=['1','2','3'].map(n=>({id:'G'+n,vi:'Lời '+n,en:'Line '+n,beats:[{title:'Shot '+n}]}));
const scenes=groups.map((g,i)=>({id:'S'+(i+1),groups:[g]}));
const d={id,request:{keyword:'Topic'},status:{stage:'REVIEW_RENDER',updatedAt:started},draft:{script:{groups},scenes}};
const plan={fps:30,scenes:scenes.map((s,i)=>({id:s.id,from:i*45,duration:45}))};
const view=boardSnapshot(d,worker,job,plan);
assert.deepEqual(view.scenes.map(s=>s.media),['built','cache','rendering']);
assert.equal(view.scenes[2].start,3);
assert.equal(view.scenes[2].end,4.5);
assert.equal(view.scenes[2].groups[0].vi,'Lời 3');
assert.ok(!boardSnapshot(d,{...worker,id:'AUTO-other'},job,plan).active);
assert.equal(boardSnapshot(d,worker,{...job,episode:'AUTO-X'},plan).log,'');
assert.equal(boardSnapshot(d,worker,{...job,log:'comment Rendering scene S2 @ 0.5x\n'},null).scenes[1].media,'waiting');
assert.equal(boardSnapshot(d,worker,{...job,log:job.log+'RENDER_REPAIR: fix\n'},null).scenes[2].media,'waiting');
const review={script:{groups},fingerprint:'one',media:[{path:'video.mp4'},{label:'Actual scene S2',path:'still.png'}]};
const checked=boardSnapshot({...d,review,output:{fingerprint:'old',files:[{path:'old.mp4'}]}},{running:false},null,plan);
assert.equal(checked.final,undefined);
assert.equal(checked.scenes[1].still,'still.png');
assert.equal(checked.scenes[0].media,'preview');
assert.equal(checked.approved,undefined);

const url='https://www.reuters.com/world/example/';
const item={id:'abc',title:'Example',evidence:[{url:'https://example.org'},{url},{url}],content:'Góc kể',hook:'Question'};
const research={topics:[item],feeds:{news:{items:[{title:item.title,url}]},trends:{items:[{title:item.title,articles:[{url}]}]}}};
for(const ref of [{topicId:item.id},{feed:'news',feedIndex:0},{feed:'trends',feedIndex:0}]){
 const keyword=item.title;
 const dailyBrief=trendingBrief({...ref,keyword},research);
 assert.deepEqual(request({keyword,dailyBrief}).dailyBrief.links,[url]);
 assert.throws(()=>trendingBrief({...ref,keyword:'Changed'},research));
}
const dated={...item,period:'1914'};
assert.equal(topicKeyword(dated),'Example — 1914');
assert.equal(trendingBrief({topicId:item.id,keyword:topicKeyword(dated)},{topics:[dated]}).title,'Example — 1914');
assert.throws(()=>trendingBrief({topicId:item.id,keyword:'Example'},{topics:[dated]}));
// Every stage the Factory reports must be recorded and have a place on the board.
const factory=fs.readFileSync(new URL('factory.mjs',import.meta.url),'utf8'),board=fs.readFileSync(new URL('web/board.js',import.meta.url),'utf8');
const reported=new Set([...factory.matchAll(/status\(p,'([A-Z_]+)'/g)].map(m=>m[1]));
assert.ok(reported.has('WRITING'));
for(const name of reported){
 const seen=[];recordStages(seen,name+': x\n');
 assert.equal(seen[0]?.stage,name);
 if(name!=='BLOCKED')assert.ok(board.includes("'"+name+"'"),name+' is missing from the board');
}
item.evidence.length=1;
assert.equal(trendingBrief({topicId:item.id,keyword:item.title},research),null);
// Progress counts finished files, whoever started the run.
const box=fs.mkdtempSync(path.join(os.tmpdir(),'board-')),put=(p,v='{}',at)=>{
 const f=path.join(box,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,typeof v==='string'?v:JSON.stringify(v));
 if(at)fs.utimesSync(f,at,at);
};
try{
 const at=(stage,more={})=>({...d,...more,status:{stage,updatedAt:new Date(5e12).toISOString()}});
 const step=(x,p)=>stepProgress(box,x,p,['engine']);
 assert.equal(step(at('WRITING')),null);
 put('factory/writing/parts.json',{value:{total:10}});put('factory/writing/outline.json');
 assert.deepEqual(step(at('WRITING')),{percent:9,label:'Đã viết 0/4 chương'});
 for(const n of [1,2,3,4])put('factory/writing/narration-'+n+'.json');
 assert.equal(step(at('WRITING')).label,'Đủ 4 chương · đang ghép cho liền mạch');
 put('factory/writing/edit.json');put('factory/writing/scenes-1.json');put('factory/writing/scenes-1-checked.json');
 assert.deepEqual(step(at('WRITING')),{percent:63,label:'Đã phân cảnh 1/4 phần'});
 assert.equal(step(at('RESEARCH')).percent,0);
 put('factory/research-v3/news.json');put('factory/research-v3/social.json');
 assert.deepEqual(step(at('RESEARCH')),{percent:50,label:'Đã tìm 2/3 nhóm nguồn'});
 const making=at('ASSETS_AND_VOICE',{draft:{...d.draft,assets:[{id:'bg_a'},{id:'bg_a-b'}]}});
 put('factory/image-cache/bg_a-b-'+'0'.repeat(20)+'.json');
 const inputs={script:{a:1},voice:{b:1},pron:[]};
 put('script.json',inputs.script);put('voice.config.json',inputs.voice);put('pronunciation.json',inputs.pron);
 put('audio/manifest.json',{inputFingerprint:'previous script',groups:{G1:{},G2:{},G3:{}}});
 assert.equal(step(making).label,'Hình 1/2 · Giọng đọc 0/3');
 put('audio/manifest.json',{inputFingerprint:fingerprint({...inputs,purpose:'factory-draft'}),groups:{G1:{}}});
 assert.deepEqual(step(making),{percent:40,label:'Hình 1/2 · Giọng đọc 1/3'});
 // One recording was made again after a complete alignment; old results do not count for it.
 put('factory/alignment.json','{}',200);put('factory/alignment-cache/'+'a'.repeat(64)+'.json','[]',100);
 for(const [n,t] of [[1,100],[2,100],[3,300]])put('audio/G'+n+'.wav','',t);
 assert.equal(step(at('ALIGNMENT')).label,'Đã khớp 2/3 đoạn lời');
 put('factory/alignment-cache/'+'b'.repeat(64)+'.json','[]',400);
 assert.equal(step(at('ALIGNMENT')).percent,99);
 const drawn={assets:[],scenes:scenes.map((s,i)=>({id:s.id,from:0,duration:[60,30,10][i],beats:[]}))};
 drawn.scenes.forEach((s,i)=>s.beats=[{background:'b'+i,actors:[],props:[],overlays:[],motion:{actions:[]}}]);
 drawn.assets=drawn.scenes.map((s,i)=>({path:'b'+i}));
 const finish=(i,t)=>{const key=sceneKey(drawn.scenes[i],drawn,['engine']),dir='renders/'+sceneCache+'/';put(dir+key+'.mp4','x');put(dir+key+'.json',{key},t)};
 finish(0,100);
 const render=step(at('REVIEW_RENDER'),drawn);
 assert.equal(render.percent,60);
 assert.deepEqual(render.scenes,{S1:'cache',S2:'rendering',S3:'waiting'});
 finish(1,6e9);finish(2,6e9);
 assert.equal(step(at('REVIEW_RENDER'),drawn).percent,99);
 assert.equal(step(at('REVIEW_RENDER'),drawn).scenes.S2,'built');
 // Approving renders nothing, so there is nothing to count.
 assert.equal(step(at('PRODUCING'),drawn),null);
 put('timeline.json','{}',100);put('factory/render-qa-before-repair.json','{}',200);
 assert.equal(step(at('RENDER_REPAIR'),drawn),null);
 put('timeline.json','{}',300);
 assert.equal(step(at('RENDER_REPAIR'),drawn).percent,99);
 const idle={active:false,scenes:[]};
 assert.equal(addProgress(idle,box,at('RESEARCH'),null,box),idle);
 assert.equal(idle.progress,undefined);
 assert.equal(addProgress({active:true,scenes:[]},box,at('REVIEW_RENDER'),{scenes:[{}]},box).progress,null);
}finally{fs.rmSync(box,{recursive:true,force:true})}
// The scene cache key must use the same files as the Factory.
assert.match(factory,/import \{[^}]*visualEngine[^}]*\} from '.\/v3-cache.mjs'/);
for(const p of paintedBy)assert.ok(factory.includes("'"+p+"'"),p+' is part of the review fingerprint');
console.log('PASS render board stage boundaries, scene mapping, worker isolation, review identity and Trending leads');
