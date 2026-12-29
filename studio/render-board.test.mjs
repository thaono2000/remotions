import assert from 'node:assert/strict';
import {request} from './factory-core.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {addProgress,stepProgress} from './board-progress.mjs';
import {fingerprint,sceneKey,sceneCache,paintedBy} from './v3-cache.mjs';
import {boardSnapshot,recordStages,topicKeyword,trendingBrief} from './render-board.mjs';
import {stopNote,stopReason} from './web/board.js';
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
 const writing=()=>step(at('WRITING',{draft:null}));
 assert.equal(writing(),null);
 // The theories come before the first line of the script.
 put('factory/writing/theories.json');assert.deepEqual(writing(),{percent:2,label:'Đang suy luận giả thuyết từ các dữ kiện'});
 put('factory/theories.json');assert.deepEqual(writing(),{percent:6,label:'Đã có 5 giả thuyết · đang lên dàn ý'});
 put('factory/writing/parts.json',{value:{total:10}});put('factory/writing/outline.json');
 assert.deepEqual(writing(),{percent:9,label:'Đã viết 0/4 chương'});
 for(const n of [1,2,3,4])put('factory/writing/narration-'+n+'.json');
 assert.equal(writing().label,'Đủ 4 chương · đang ghép cho liền mạch');
 put('factory/writing/edit.json');put('factory/writing/scenes-1.json');put('factory/writing/scenes-1-checked.json');
 assert.deepEqual(writing(),{percent:63,label:'Đã phân cảnh 1/4 phần'});
 // The chapters of the finished script say nothing about a search for other theories.
 const beside=message=>step({...d,status:{stage:'WRITING',message,updatedAt:d.status?.updatedAt}});
 assert.deepEqual(beside('Work out other theories from the same facts'),{percent:null,label:'Đang tìm 5 giả thuyết khác'});assert.equal(beside('Compare the theories with their sources'),null);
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
// A stopped step is told in one sentence, with the time on the clock of this Mac.
const stack=why=>'Worker /opt/homebrew/bin/node failed: file:///studio/core.mjs:1\nexport function insist(ok,message){if(!ok)throw new Error(message)}\n      ^\n\nError: '+why+'\n    at insist (file:///studio/core.mjs:1:49)\n    at async onImport.tracePromise.__proto__ (node:internal/modules/esm/loader:646:26)\n\nNode.js v26.3.0\n';
const day=(d,h,m=0)=>new Date(2026,11,d,h,m).getTime(),failed=new Date(day(26,15,31)).toISOString(),told=(text,now=day(26,15,32))=>stopReason(text,failed,now);
const used="Claude failed or its allowance is used up. You've hit your session limit · resets 3:40pm (Asia/Saigon)";
assert.deepEqual(told(stack(used)+' ; '+stack(used)),{limited:true,back:false,other:'GPT',said:'Claude hết hạn mức phiên, 15:40 mới có lại.'});
assert.deepEqual(told(stack(used),day(26,16,7)),{limited:true,back:true,other:'GPT',said:'Claude hết hạn mức phiên, đã có lại từ 15:40.'});
assert.equal(told(stack(used),day(27,9)).said,'Claude hết hạn mức phiên, đã có lại từ 15:40 ngày 26/12.');
assert.equal(told(stack(used.replace('3:40pm','2am'))).said,'Claude hết hạn mức phiên, 02:00 ngày 27/12 mới có lại.');
assert.equal(told(stack(used.replace('session','weekly').replace('3:40pm','Jan 2, 3pm'))).said,'Claude hết hạn mức tuần, 15:00 ngày 2/1 mới có lại.');
assert.equal(told(stack(used.replace(/ · .*/,''))).said,'Claude hết hạn mức phiên.');
assert.deepEqual(told(stack("Codex failed or quota exhausted. No paid fallback. You've hit your usage limit. Try again at Dec 28th, 2026 9:05 AM.")),{limited:true,back:false,other:'Claude',said:'ChatGPT hết hạn mức, 09:05 ngày 28/12 mới có lại.'});
assert.deepEqual(told(stack("GPT image failed or the ChatGPT allowance is used up. No paid fallback. You've hit your usage limit. Try again at 4:05 PM.")),{limited:true,back:false,other:null,said:'ChatGPT hết hạn mức, 16:05 mới có lại.'});
// A team account says it in another way, and another scene may have failed before it.
assert.deepEqual(told("Cannot read properties of null (reading 'x'); "+stack('Codex failed or quota exhausted. No paid fallback. Your workspace is out of credits. Add credits to continue.')),{limited:true,back:false,other:'Claude',said:'ChatGPT hết hạn mức.'});
// The same tool can fail for another reason, and most failures are not about an allowance.
assert.deepEqual(told(stack('Claude failed or its allowance is used up. Connection closed')),{limited:false,back:false,other:null,said:'Bước này bị lỗi: Connection closed'});
assert.equal(told('Traceback (most recent call last): voice.py ValueError: No audio').said,'Bước này bị lỗi: No audio');
assert.equal(told('Tác vụ dừng trước khi tạo tập').said,'Tác vụ dừng trước khi tạo tập');
assert.ok(told(stack('a'.repeat(900))).said.length<320);
assert.equal(told(undefined).said,'');
// A used-up allowance names its run and the account in use now.
{
 const updated=new Date(2026,11,28,10,20).toISOString(),now=new Date(2026,11,28,10,39).getTime(),error='Error: Codex failed or quota exhausted. No paid fallback. You’ve hit your usage limit. Try again at 2:31 PM.';
 const one={active:'main',accounts:[{id:'main',name:'Máy này'}]},two={active:'b',accounts:[...one.accounts,{id:'b',name:'Thứ hai'}]};
 assert.equal(stopNote({error,updated,gpt:one},now),'Lần chạy lúc 10:20 dừng lại: ChatGPT hết hạn mức, 14:31 mới có lại.');
 assert.match(stopNote({error,updated,gpt:two},now),/tài khoản GPT “Thứ hai”.*bấm Chạy tiếp/);
 assert.doesNotMatch(stopNote({error:error.replace('Codex','Claude'),updated,gpt:two},now),/tài khoản GPT/);
 const out='Error: Codex failed or quota exhausted. No paid fallback. Your access token could not be refreshed because your refresh token was revoked. Please log out and sign in again.';
 assert.match(stopNote({error:out,updated,gpt:two},now),/đăng xuất.*nhập đúng tên “Thứ hai”/);assert.match(stopNote({error:out,updated,gpt:one},now),/đăng nhập lại trong Codex/i);
 assert.equal(stopNote({error:'Error: Disk is full',updated,gpt:two},now),stopReason('Error: Disk is full',updated,now).said);
}
console.log('PASS render board stage boundaries, scene mapping, worker isolation, review identity and Trending leads');
