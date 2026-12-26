import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {breakoutDesk,breakoutTitles,channelOf,findBreakouts,starters} from './breakouts.mjs';
import {pending} from './topic-vi.mjs';

const now=Date.parse('2026-12-26T00:00:00Z'),ago=days=>new Date(now-days*86400000).toISOString();
const video=(id,days,views)=>({id,title:'Video '+id,publishedAt:ago(days),views,observedAt:ago(0)});
const usual=[40,50,60,70].map(d=>video('old'+d,d,100000));
const own=(...items)=>[{id:'UC1',name:'One',items}];
const folder=t=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'breakouts-'));t.after(()=>fs.rmSync(dir,{recursive:true}));return dir};
const saved=dir=>JSON.parse(fs.readFileSync(path.join(dir,'breakouts.local.json'),'utf8'));

test('a video is measured against the usual video of its own channel',()=>{
 const [v,...rest]=findBreakouts(own(video('hit',10,1000000),...usual),now);
 assert.deepEqual([v.id,v.times,v.typical,v.peers,Math.round(v.perHour),v.channel],['hit',10,100000,4,4167,{id:'UC1',name:'One'}]);assert.equal(rest.length,0);
 // Two days old and still collecting views: they do not make the usual figure look small.
 assert.equal(findBreakouts(own(video('new1',2,1000),video('new2',1,900),video('new3',1,800),video('hit',10,1000000),...usual),now)[0].typical,100000);
 for(const [why,items] of [['older than 30 days',[video('x',31,1000000),...usual]],['under three times the usual',[video('x',10,299000),...usual]],
  ['too few views',[video('x',10,49999),...usual.map(u=>({...u,views:10}))]],['too few videos to compare',[video('x',10,1000000),...usual.slice(1)]],['no figure',[video('x',10,null),...usual]]])
  assert.deepEqual(findBreakouts(own(...items),now),[],why);
 const two=findBreakouts([...own(video('a',10,400000),...usual),{id:'UC2',name:'Two',items:[video('b',5,900000),...usual]}],now);
 assert.deepEqual(two.map(x=>x.id),['b','a']);
});

test('a look asks again after an error and keeps what it had',async t=>{
 const dir=folder(t),[first,second,third]=starters.map(c=>c.id),asked={};let down=new Set([third]),clock=now,period=[video('hit',10,1000000),...usual];
 const desk=breakoutDesk(dir,{clock:()=>clock,pauses:[0,0,0],feed:async id=>{
  asked[id]=(asked[id]??0)+1;
  if(down.has(id)||id===second&&asked[id]===1)throw Error('Feed HTTP 503');
  return {items:id===first?period:[],whole:true};
 }});
 assert.deepEqual(desk.state().videos,[]);
 const look=desk.refresh();assert.equal(desk.state().running,true);assert.equal(desk.state().total,starters.length);await look;
 let s=desk.state();
 assert.deepEqual([s.running,s.checkedAt,asked[first],asked[second],asked[third]],[false,ago(0),1,2,4]);
 assert.deepEqual(s.channels.filter(c=>c.missing).map(c=>c.id),[third]);assert.deepEqual(s.videos.map(v=>v.id),['hit']);
 // Nothing is asked again at once; what failed is asked first, the rest after half a day.
 desk.tick();assert.equal(desk.state().running,false);
 clock+=1200000;down=new Set();desk.tick();assert.equal(desk.state().total,1);
 while(desk.state().running)await new Promise(r=>setTimeout(r,1));
 assert.equal(desk.state().channels.some(c=>c.missing),false);assert.equal(asked[first],1);
 // An outage loses nothing. A video that left the list by age stays, one taken down goes.
 clock+=43200000;down=new Set(starters.map(c=>c.id));await desk.refresh();
 assert.deepEqual(desk.state().videos.map(v=>v.id),['hit']);assert.equal(desk.state().checkedAt,ago(0),'an outage is not a look');
 down=new Set();period=[video('fresh',1,5000),video('hit',10,1000000)];await desk.refresh();
 assert.deepEqual(saved(dir).feeds[first].items.map(v=>v.id),['fresh','hit','old40','old50','old60','old70']);
 period=[video('fresh',1,6000),video('old40',40,100000)];await desk.refresh();
 assert.deepEqual(saved(dir).feeds[first].items.map(v=>v.id),['fresh','old40','old50','old60','old70']);
});

test('without the list of long videos, the list of all uploads serves and Shorts stay out',async t=>{
 const dir=folder(t),id=starters[0].id,real=globalThis.fetch,seen=[];t.after(()=>{globalThis.fetch=real});
 const entry=(v,days,views,kind)=>'<entry><yt:videoId>'+v+'</yt:videoId><title>'+v+'</title><link rel="alternate" href="https://www.youtube.com/'+(kind==='short'?'shorts/':'watch?v=')+v+'"/><published>'+ago(days)+'</published><media:statistics views="'+views+'"/></entry>';
 let long=false;
 globalThis.fetch=async url=>{
  const q=new URL(url).searchParams,playlist=q.get('playlist_id');seen.push(playlist??q.get('channel_id'));
  if(playlist!=='UULF'+id.slice(2)&&q.get('channel_id')!==id)return new Response('<feed></feed>');
  if(playlist)return long?new Response('<feed>'+['aaaaaaaaaaa','bbbbbbbbbbb','ccccccccccc','ddddddddddd','eeeeeeeeeee'].map((v,i)=>entry(v,10+i*10,i?100000:900000)).join('')+'</feed>'):new Response('',{status:503});
  return new Response('<feed>'+entry('sssssssssss',1,9000000,'short')+entry('aaaaaaaaaaa',10,900000)+'</feed>');
 };
 const desk=breakoutDesk(dir,{clock:()=>now,pauses:[0]});await desk.refresh();
 assert.deepEqual(saved(dir).feeds[id].items.map(v=>v.id),['aaaaaaaaaaa']);
 assert.deepEqual(desk.state().channels.filter(c=>c.missing).map(c=>c.id),[id],'one long video is not enough to compare');
 assert.deepEqual(seen.filter(x=>x.endsWith(id.slice(2))),['UULF'+id.slice(2),id,'UULF'+id.slice(2),id]);
 long=true;await desk.refresh();
 assert.deepEqual(desk.state().videos.map(v=>[v.id,v.times]),[['aaaaaaaaaaa',9]]);assert.equal(desk.state().channels.some(c=>c.missing),false);
});

test('a channel is added by any link and removed again',async t=>{
 const dir=folder(t),id='UC'+'n'.repeat(22),pages=[];
 const page=async url=>{pages.push(url);
  if(url.includes('/oembed'))return JSON.stringify({author_url:'https://www.youtube.com/@NewOne'});
  if(url.includes('@Nobody'))throw Error('Không tìm thấy kênh hoặc video này trên YouTube.');
  const known=url.includes('@Known')?starters[0].id:id;
  return '<meta property="og:title" content="New &amp; One"><link rel="alternate" type="application/rss+xml" title="RSS" href="https://www.youtube.com/feeds/videos.xml?channel_id='+known+'">'};
 for(const link of ['@NewOne','youtube.com/@NewOne/videos','https://m.youtube.com/channel/'+id+'?x=1','https://youtu.be/dQw4w9WgXcQ?si=1','https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3','https://www.youtube.com/shorts/dQw4w9WgXcQ'])
  assert.deepEqual(await channelOf(link,page),{id,name:'New & One'},link);
 assert(pages.every(p=>p.startsWith('https://www.youtube.com/')));
 const before=pages.length;
 for(const link of ['','https://example.com/@NewOne','https://youtube.com.example.com/@NewOne','https://www.youtube.com/results?search_query=x','https://youtu.be/short','file:///etc/passwd',null,{},'@'+'x'.repeat(400)])
  await assert.rejects(channelOf(link,page),/Dán link kênh/);
 assert.equal(pages.length,before,'a refused link is never opened');
 const desk=breakoutDesk(dir,{clock:()=>now,pauses:[],page,feed:async()=>({items:[],whole:true})}),names=()=>desk.state().channels.map(c=>c.id);
 await assert.rejects(desk.follow('@Nobody'),/Không tìm thấy/);await assert.rejects(desk.follow('@Known'),/đang theo dõi/);
 assert.deepEqual(await desk.follow('@NewOne'),{id,name:'New & One'});assert(names().includes(id));await assert.rejects(desk.follow('@NewOne'),/đang theo dõi/);
 while(desk.state().running)await new Promise(r=>setTimeout(r,1));
 desk.unfollow(id);desk.unfollow(starters[0].id);assert.equal(names().length,starters.length-1);assert(!(id in saved(dir).feeds));
 for(const x of [id,'../x',null])assert.throws(()=>desk.unfollow(x));
 // A starting channel comes back once, not as a second entry.
 await desk.follow('@Known');assert.deepEqual(names().sort(),starters.map(c=>c.id).sort());assert.deepEqual(saved(dir).added,[]);
});

test('the titles on the page get their Vietnamese line',t=>{
 const dir=folder(t),today=Date.now(),at=d=>new Date(today-d*86400000).toISOString(),make=(id,d,views)=>({id,title:'Video '+id,publishedAt:at(d),views,observedAt:at(0)});
 assert.deepEqual(breakoutTitles(dir),[]);
 fs.writeFileSync(path.join(dir,'breakouts.local.json'),JSON.stringify({feeds:{[starters[0].id]:{observedAt:at(0),items:[make('hit',10,1000000),...[40,50,60,70].map(d=>make('old'+d,d,100000))]}}}));
 assert.deepEqual(pending(dir).missing,['Video hit'],'only what is shown is translated');
 fs.writeFileSync(path.join(dir,'breakouts.local.json'),'{');assert.deepEqual(breakoutTitles(dir),[]);
});

test('every starting channel is listed once with a valid code',()=>{
 assert.equal(new Set(starters.map(c=>c.id)).size,starters.length);assert(starters.every(c=>/^UC[\w-]{22}$/.test(c.id)&&c.name.trim()));
});

test('the dashboard serves the section and guards its actions',async t=>{
 const probe=net.createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));const {port}=probe.address();await new Promise(r=>probe.close(r));
 const child=spawn(process.execPath,[path.join(path.dirname(fileURLToPath(import.meta.url)),'app.mjs')],{env:{...process.env,STUDIO_DAILY_NEWS:'0',STUDIO_PORT:String(port)},stdio:'ignore'});
 t.after(()=>child.kill());const base='http://127.0.0.1:'+port;
 let home;for(let i=0;i<80&&!home;i++)home=await fetch(base).catch(()=>new Promise(r=>setTimeout(r,100)));
 assert.match(home.headers.get('content-security-policy'),/img-src 'self' https:\/\/i\.ytimg\.com;/);
 assert.match(await (await fetch(base+'/breakouts.js')).text(),/export function mountBreakouts/);assert.match(await (await fetch(base+'/app.js')).text(),/from '\.\/breakouts\.js'/);
 const view=await (await fetch(base+'/api/breakouts')).json();assert(Array.isArray(view.videos)&&view.channels.length);assert.equal(view.running,false,'STUDIO_DAILY_NEWS=0 must not ask YouTube');
 const {token}=await (await fetch(base+'/api/state')).json(),send=(url,body,headers={})=>fetch(base+url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
 for(const url of ['/api/breakouts','/api/breakouts/follow','/api/breakouts/unfollow'])assert.equal((await send(url,{})).status,400,'no action without the token');
 const mine={'X-Studio-Token':token,Origin:base};
 assert.match(await (await send('/api/breakouts/follow',{link:'https://example.com'},mine)).text(),/Dán link kênh/);assert.equal((await send('/api/breakouts/unfollow',{id:'UC1'},mine)).status,400);
});
