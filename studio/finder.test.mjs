import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {assumed,chance,demandOf,deskTitles,finderDesk,interest,parseHot,RULE} from './finder.mjs';
import {alike,chosen,csv,estimate} from './web/finder.js';

const DAY=86400000,now=Date.parse('2026-12-28T00:00:00Z'),at=d=>new Date(now-d*DAY).toISOString();
const make=(id,d,views,title)=>({id:id.padEnd(11,'x'),title,publishedAt:at(d),views,observedAt:at(0)});
const source={channels:[{id:'UC1',name:'One'},{id:'UC2',name:'Two'}],feeds:{
 UC1:{items:[make('hit',20,900000,'Why Rome Fell'),...[30,40,50,60].map((d,i)=>make('a'+i,d,100000,'Quiet day '+i))]},
 UC2:{items:[make('war',10,50000,'The War Explained'),...[30,40,50,60].map((d,i)=>make('b'+i,d,50000,'Bank story '+i))]}}};
const folder=t=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'finder-'));t.after(()=>fs.rmSync(d,{recursive:true}));return d};
const reply=body=>({ok:true,status:200,json:async()=>body,text:async()=>body});
const open=(t,request=()=>assert.fail('no request expected'))=>{const dir=folder(t);return {dir,desk:finderDesk(dir,{saved:()=>source,clock:()=>now,request})}};

test('a video is measured against its own channel',t=>{
 const s=open(t).desk.state(),hit=s.videos.find(v=>v.title==='Why Rome Fell');
 assert.equal(hit.times,9);assert.equal(hit.rank,1);assert.deepEqual(hit.niches,['past']);assert.equal(hit.perDay,45000);
 assert.equal(s.niches.find(n=>n.id==='past').out,1);assert.equal(s.ownMoney,false);
});

test('the filters, the hidden list and similar videos agree',t=>{
 const {desk}=open(t),f={text:'',without:'',times:'3',views:'0',days:'0',niche:'',sort:'times',one:false,channel:'',like:''},titles=(more,s=desk.state())=>chosen(s,{...f,...more},()=>'',now).map(v=>v.title);
 assert.deepEqual(titles({}),['Why Rome Fell']);assert.equal(titles({times:'0'}).length,10);assert.equal(titles({times:'0',one:true}).length,2);
 assert.deepEqual(titles({times:'0',text:'war, rome',without:'fell'}),['The War Explained']);assert.deepEqual(titles({days:'7'}),[]);
 desk.hide({id:'hitxxxxxxxx'});assert.deepEqual(titles({}),[]);desk.hide({id:'hitxxxxxxxx',hide:false});assert.equal(titles({}).length,1);assert.throws(()=>desk.hide({id:'../x'}),/không hợp lệ/);
 const s=desk.state(),bank=s.videos.find(v=>v.title==='Bank story 1');assert.deepEqual(alike(bank,s.videos).map(v=>v.title).sort(),['Bank story 0','Bank story 2','Bank story 3']);
});

test('interest over time, demand and the suggestion',()=>{
 const x=interest('2024-12-28',Array.from({length:730},(_,i)=>i<700?100:200));
 assert.equal(x.now,200);assert.equal(x.month,100);assert.equal(x.lastYear,100);assert.equal(x.season.length,12);assert.equal(x.peak.views,200);
 assert.equal(interest('2026-12-20',[1,2,3]).now,null);assert.equal(demandOf(0),0);assert.equal(demandOf(null),null);assert.equal(demandOf(1e9),100);
 assert(chance({now:1000,month:20},0)>chance({now:1000,month:20},4));assert.equal(chance({now:null},0),null);
});

test('keywords are read one after the other, kept for later and checked first',async t=>{
 let asked=0,busy=0;const request=async url=>{
  asked++;assert.equal(++busy,1,'one question at a time');await new Promise(r=>setTimeout(r,2));busy--;
  if(url.includes('list=search'))return reply({query:{search:[{title:url.includes('nothing')?undefined:'Roman Empire'}]}});
  if(url.includes('pageviews/per-article'))return reply({items:[{timestamp:'2026122500',views:10},{timestamp:'2026122700',views:30}]});
  return reply({query:{pages:[{index:1,title:'Rome',pageviews:{a:10,b:null,c:20}}]}});
 };
 const {desk,dir}=open(t,request),x=await desk.keywords({words:'Rome, nothing',lang:'en'});
 assert.deepEqual(x.words[0].daily,[10,0,30]);assert.equal(x.words[0].desk.videos,1);assert.equal(x.words[0].related[0].perDay,15);assert.equal(x.words[1].interest,null);assert.equal(asked,4);
 await desk.keywords({words:'rome',lang:'en'});assert.equal(asked,4,'answered from the file');assert.equal(desk.state().library.length,2);
 assert.throws(()=>desk.keywords({words:'a,b,c,d,e,f',lang:'en'}),/1–5/);assert.throws(()=>desk.keywords({words:'a',lang:'../x'}),/ngôn ngữ/);
 assert(fs.existsSync(path.join(dir,'finder.local.json')));assert.throws(()=>desk.keywords({words:'!!!',lang:'en'}),/1–5/);
 const vi=(await desk.keywords({words:'đế chế',lang:'vi'})).words[0];assert.equal(vi.desk.recent,null);assert.equal(vi.related[0].recent,null);
});

test('a busy or silent source is told plainly',async t=>{
 await assert.rejects(open(t,async()=>({ok:false,status:429})).desk.hot('US'),/giới hạn/);
 await assert.rejects(open(t,async()=>{throw Error('offline')}).desk.hot('US'),/chưa trả lời/);await assert.rejects(open(t).desk.hot('XX'),/danh sách/);
 assert.throws(()=>parseHot('<html>'),/chưa trả lời/);
 assert.deepEqual(parseHot('<rss><item><title><![CDATA[a & <b>]]></title><ht:approx_traffic>200+</ht:approx_traffic></item></rss>').map(x=>[x.word,x.traffic]),[['a &  b','200+']]);
});

test('an error page is not an answer, and old counts are not today\'s',async t=>{
 const {desk}=open(t,async()=>reply({error:{code:'too-busy'}}));await assert.rejects(desk.keywords({words:'rome',lang:'en'}),/đang bận/);assert.equal(desk.state().library.length,0);
 const x=interest('2026-06-01',Array(60).fill(500),now);assert.equal(x.now,null);assert.equal(x.all,500);
});

test('an unreadable file is set aside and the page still opens',t=>{
 const {desk,dir}=open(t),file=path.join(dir,'finder.local.json');fs.writeFileSync(file,'{"ideas":[');assert.deepEqual(desk.state().ideas,[]);assert.deepEqual(deskTitles(dir,now).includes('x'),false);
 desk.idea({title:'New'});assert.equal(desk.state().ideas.length,1);assert.equal(fs.readdirSync(dir).filter(f=>f.includes('.broken-')).length,1);
 fs.writeFileSync(file,'{"ideas":null,"money":[]}');assert.deepEqual(desk.state().ideas,[]);assert.equal(desk.state().ownMoney,false);
});

test('ideas are saved once and removed again',t=>{
 const {desk,dir}=open(t);desk.idea({video:'hitxxxxxxxx'});assert.throws(()=>desk.idea({video:'hitxxxxxxxx'}),/đã lưu/);desk.idea({title:' <b>Pizza</b> '});
 assert.equal(desk.state().ideas.length,2);assert(!desk.state().ideas[0].title.includes('<'));assert(deskTitles(dir,now).includes('Why Rome Fell'));
 desk.idea({remove:'hitxxxxxxxx'});assert.equal(desk.state().ideas.length,1);assert.throws(()=>desk.idea({title:' '}),/Ghi ý tưởng/);
});

test('money follows the given assumptions and the rule of 2027',t=>{
 const m={...assumed(),rpm:5,perMonth:4,hours:5,minutes:6,share:10,subsPer1000:10},e=estimate(100000,m,RULE);
 assert.equal(e.each,10000);assert.equal(e.income,200);assert.equal(e.perHour,10);assert.equal(e.hours,4000);assert.equal(e.months,2.5);
 assert.equal(estimate(100000,{...m,minutes:.5},RULE).months,Infinity,'hours older than a year no longer count');assert.equal(estimate(null,m,RULE),null);
 const old=(watched,subs,views)=>estimate(views,{...m,watched,subs},RULE).months;
 assert.equal(old(8000,1000,100000),0);assert.equal(old(8000,0,2500),Infinity,'old hours run out before the subscribers come');assert(Math.abs(old(5000,1000,25000)-3000/(1000-5000/12))<1e-9);
 const {desk}=open(t);assert.throws(()=>desk.money({...m,rpm:'5'}),/giới hạn/);assert.equal(desk.money(m).money.rpm,5);assert.equal(desk.state().ownMoney,true);
});

test('a title that looks like a formula stays text in the CSV',()=>{
 assert.equal(csv([['=1+1','a,b','say "hi"',-2]]),'\ufeff\'=1+1,"a,b","say ""hi""",-2');
});
