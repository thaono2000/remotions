import assert from 'node:assert/strict';
import {request} from './factory-core.mjs';
import fs from 'node:fs';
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
console.log('PASS render board stage boundaries, scene mapping, worker isolation, review identity and Trending leads');
