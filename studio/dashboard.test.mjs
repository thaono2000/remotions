import assert from 'node:assert/strict';
import net from 'node:net';
import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const studio=path.dirname(fileURLToPath(import.meta.url));
const probe=net.createServer();
await new Promise((resolve,reject)=>{probe.once('error',reject);probe.listen(0,'127.0.0.1',resolve)});
const port=probe.address().port;await new Promise(resolve=>probe.close(resolve));
const base='http://127.0.0.1:'+port;
const child=spawn(process.execPath,[path.join(studio,'app.mjs')],{env:{...process.env,STUDIO_DAILY_NEWS:'0',STUDIO_PORT:String(port)},stdio:['ignore','pipe','pipe']});
let log='';child.stdout.on('data',x=>log+=x);child.stderr.on('data',x=>log+=x);
try{
 let ready=false;for(let i=0;i<80;i++){if(child.exitCode!==null)break;try{const r=await fetch(base,{signal:AbortSignal.timeout(500)});if(r.ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}
 assert.ok(ready,'Dashboard failed to start: '+log);
 const response=await fetch(base);assert.match(await response.text(),/Remotion Simplified Studio/);
 const js=await (await fetch(base+'/app.js')).text();assert.match(js,/const tabs=\['Factory','Trending','Channel'\]/);assert.doesNotMatch(js,/Kho hình|\/api\/image|state\.gallery/);assert.match(js,/Giả thuyết trong video/);assert.match(js,/Suy ra từ/);assert.match(js,/\/api\/factory\/rewrite/);assert.match(js,/The theories are labelled as theories, not established facts\./);assert.match(js,/Tìm theo từ khóa/);assert.match(js,/mountBreakouts/);assert.match(js,/Viết kịch bản/);assert.match(js,/Đọc và duyệt/);assert.match(js,/\/api\/factory\/approve-script/);assert.match(js,/Duyệt video này/);assert.match(js,/Sửa theo yêu cầu/);
 const state=await (await fetch(base+'/api/state')).json();assert.ok(!('gallery' in state));assert.ok(state.token);
 const factory=await (await fetch(base+'/api/factory')).json();assert.ok(Array.isArray(factory.episodes));assert.equal(typeof factory.worker.running,'boolean');assert.equal(typeof factory.configuration.includedCodexQuota,'boolean');
 for(const e of factory.episodes)assert.ok('title' in e&&'thumbnail' in e&&typeof e.approved==='boolean');
 const own=await (await fetch(base+'/api/channel')).json();assert.equal(typeof own.configured,'boolean');
 assert.equal((await fetch(base+'/api/channel',{method:'POST'})).status,400);
 const disk=await (await fetch(base+'/api/storage')).json();assert.deepEqual(Object.keys(disk.episodes).sort(),factory.episodes.map(e=>e.id).sort());
 // Neither an unknown episode nor a missing confirmation may remove anything.
 for(const b of [{id:'AUTO-V3-none',confirmed:true},{id:factory.episodes[0]?.id}]){const r=await fetch(base+'/api/factory/delete',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':state.token,Origin:base},body:JSON.stringify(b)});assert.equal(r.status,400)}
 // A page that was open while the dashboard restarted holds the old token: it gets the new one and asks again.
 const page=Function('base','let state={token:"from before the restart"};const fetch=(url,o={})=>globalThis.fetch(base+url,{...o,headers:{...o.headers,Origin:base}});'+js.slice(js.indexOf('async function get('),js.indexOf('function bind('))+'return {post,token:()=>state.token}')(base);
 await assert.rejects(page.post('/api/factory/delete',{id:'AUTO-V3-none',confirmed:true}),e=>!/token/.test(e.message));assert.equal(page.token(),state.token);
 // A script is approved only with the key of the words that were shown.
 for(const id of ['AUTO-V3-none',...factory.episodes.map(e=>e.id)]){const r=await fetch(base+'/api/factory/approve-script',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':state.token,Origin:base},body:JSON.stringify({id,key:'other words',confirmed:true})});assert.equal(r.status,400)}
 // Neither does a request for other theories or a new script, unless it names the draft on the page.
 for(const command of ['theories','rewrite'])for(const id of ['AUTO-V3-none',...factory.episodes.map(e=>e.id)]){const r=await fetch(base+'/api/factory/'+command,{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':state.token,Origin:base},body:JSON.stringify({id,draftHash:'another draft',picks:[0,1]})});assert.equal(r.status,400)}
 assert.deepEqual(Object.keys(factory.models),['research','script','artwork','director']);assert.equal(typeof factory.modelsLocked,'boolean');assert.ok(Array.isArray(factory.workers));assert.ok(Array.isArray(factory.limits));assert.equal(typeof factory.backup,'boolean');assert.match(await (await fetch(base+'/ai-time.mjs')).text(),/returnsAt/);
 const unqueue=await fetch(base+'/api/factory/unqueue',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':state.token,Origin:base},body:JSON.stringify({job:'none'})});assert.equal(unqueue.status,400);assert.match(await unqueue.text(),/hàng chờ/);
 // Refused before anything is written: this test uses the real configuration.
 const models=await fetch(base+'/api/factory/models',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':state.token,Origin:base},body:JSON.stringify({step:'script',value:'claude:unknown'})});
 assert.equal(models.status,400);assert.match(await models.text(),/danh sách|Đang có tác vụ/);
 const research=await (await fetch(base+'/api/research')).json();assert.ok(research.channels.length>=5);assert.ok(Array.isArray(research.topics));assert.ok(Array.isArray(research.patterns));
 const daily=await (await fetch(base+'/api/research/daily')).json();
 assert.ok(Array.isArray(daily.events)&&!('archive' in daily));assert.equal(daily.vi.running,false,'STUDIO_DAILY_NEWS=0 must not call Claude');
 const vi=await (await fetch(base+'/api/research/vi')).json();assert.equal(typeof vi.titles,'object');assert.deepEqual(research.vi,vi.titles);
 assert.ok(daily.events.every(e=>Array.isArray(e.overlap)));assert.doesNotMatch(js,/\b(?:confirm|alert|prompt)\(/,'Use the Studio dialog, not the browser box');assert.ok(research.topics.every(t=>Array.isArray(t.overlap)));
 assert.deepEqual(await (await fetch(base+'/api/research/overlap?title=')).json(),[]);
 assert.equal((await fetch(base+'/api/research/daily',{method:'POST'})).status,400);
 assert.match(js,/data-daily-id/);
 for(const payload of [{topicId:'invalid'},{feed:'news',feedIndex:-1},{dailyId:'invalid'},{dailyBrief:{links:[]}}]){
  const res=await fetch(base+'/api/factory/start',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':state.token,Origin:base},body:JSON.stringify(payload)});
  assert.equal(res.status,400);
  assert.match(await res.text(),/Đề tài đã thay đổi|Chủ đề đã thay đổi|Select an existing daily idea/);
 }
 const publishers=await (await fetch(base+'/api/research/news-sources.json')).json();assert(publishers.some(p=>p.domain==='reuters.com'));
 // The picture library is gone, for artwork that is still in the registry too.
 assert.equal((await fetch(base+'/api/image/british_wwi_officer_meme_character')).status,404);
 const shown=factory.episodes.find(e=>e.thumbnail);
 if(shown){const image=await fetch(base+'/api/factory/media/'+shown.id+'?path='+encodeURIComponent(shown.thumbnail));assert.equal(image.status,200);assert.match(image.headers.get('content-type'),/^image\//);const pixels=Buffer.from(await image.arrayBuffer());assert.equal(pixels.subarray(0,8).toString('hex'),'89504e470d0a1a0a')}
 const blocked=await fetch(base+'/api/research/refresh',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'trends'})});assert.equal(blocked.status,400);
 console.log('PASS: live dashboard HTTP, research endpoints, three pages, no picture library, '+(shown?'episode PNG response':'no episode picture to check')+' and action-token guard. No data written; no feed or render invoked.');
}finally{child.kill();await new Promise(resolve=>{if(child.exitCode!==null||child.signalCode!==null)resolve();else child.once('close',resolve)})}
