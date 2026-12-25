import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {dailyDesk,rankEvents,briefFor,validateBrief,historyFromPackets} from './daily-news.mjs';
import {publisherFor} from './news.mjs';
import {parseHeadlines} from './research.mjs';
import {request} from './factory-core.mjs';
import {gatherPrompt} from './v3-research.mjs';

const now=Date.parse('2026-01-15T23:59Z'),day=86400000;
const iso=ms=>new Date(ms).toISOString();
const story=(domain,title,id='story')=>({domain,publisher:domain,title,url:'https://'+domain+'/'+id,publishedAt:iso(now-60000)});
const bbc=story('bbc.com','Federal Reserve cuts interest rates as inflation slows');
const xml=(credit)=>'<rss><item><title><![CDATA[Mỹ giảm l&atilde;i suất]]></title><link>'+bbc.url+'?utm_source=test#x</link><pubDate>'+iso(now)+'</pubDate>'+credit+'</item></rss>';
for(const [credit,origin] of [
 ['<dc:creator>Staff and Reuters</dc:creator>','reuters.com'],
 ['<description>NEW YORK (AP) — headline</description>','apnews.com'],
 ['<author>Agence France-Presse</author>','afp.com']
]){
 const [a]=parseHeadlines(xml(credit),publisherFor(bbc.domain),now);
 assert.equal(a.originDomain,origin);
 assert.equal(a.url,bbc.url);
 assert.equal(a.title,'Mỹ giảm lãi suất');
}

const all=[
 {...bbc,originDomain:'reuters.com'},bbc,
 {...story('dw.com','Fed cuts rates after inflation eases'),originDomain:'reuters.com'},
 story('nytimes.com',bbc.title),
 story('theguardian.com','Fed cuts rates despite inflation fears'),
 story('bbc.com','Fed cuts rates and inflation slows','another'),
 story('abcnews.com','Fed cuts rates on weak inflation','wireStory/report'),
 story('dw.com','Opinion: Fed cuts rates amid inflation concerns','opinion')
];
const rank=(items,archive=[],history)=>rankEvents(items,archive,history,now);
const [lead]=rank(all);
assert.equal(rank(all).length,1);
assert.equal(lead.articles.length,7);
assert.equal(lead.origins,2);
assert.equal(rank([bbc,story('dw.com','Fed raises interest rates as inflation slows')]).length,2);
assert.equal(rank([bbc,story('thanhnien.vn','Fed giảm lãi suất khi lạm phát hạ nhiệt')]).length,1);
const multi=rank([bbc,story('dw.com','SpaceX launches Starship rocket on orbital mission'),story('thanhnien.vn','SpaceX phóng Starship lên quỹ đạo trong chuyến bay thử tên lửa')]);
assert.equal(multi.length,2);
assert.equal(multi[0].origins,2);
assert.equal(rank([{...bbc,publishedAt:iso(now-4*day)}]).length,0);
assert.equal(rank([all.at(-1),all.at(-2)]).length,0);
assert.equal(rank(Array.from({length:28},(_,i)=>story('bbc.com',"'Festival "+i+"' Alpha"+i+' Bravo'+i+' Charlie'+i,String(i)))).length,20);
assert.equal(lead.score,Object.values(lead.components).reduce((a,b)=>a+b,0));
assert.ok(lead.score>rank([bbc])[0].score&&lead.score<=100);
assert.match(lead.hook,/What—WHAT/);
const tragedy=rank([story('bbc.com','Flood strikes coastal town leaving victims homeless')])[0];
assert.ok(tragedy.serious);
assert.equal(tragedy.components.humor,0);
const slate=rank(Array.from({length:30},(_,i)=>story('bbc.com',i<10?'Flood City'+i+' Region'+i:"'Fair "+i+"' Venue"+i+' City'+i+' Prize'+i,String(i))));
assert.equal(slate.length,20);
assert.ok(slate.filter(e=>e.serious).length<=4);
assert.equal(rank([story('thanhnien.vn','Ai sẽ thay đổi luật giao thông')])[0].category,'Thời sự');

const old={...bbc,url:bbc.url+'-old',publishedAt:iso(now-6*day)};
const [withHistory]=rank([bbc],[old]);
assert.equal(withHistory.context[0].url,old.url);
assert.match(withHistory.historyQuery,/before:2026-01-12/);
const accepted={...old,kind:'reporting',publicationDate:old.publishedAt,verified:true,observedAt:iso(now-1000),verification:{status:'corroborated'}};
const rejected={source:{...accepted,url:accepted.url+'?utm_medium=rss',observedAt:iso(now)},verdict:{status:'conflicting'}};
const packets=[{sources:[accepted,accepted],excluded:[]}];
const good=historyFromPackets(packets);
assert.equal(good.counts.get(bbc.domain).corroborated,1);
const bad=historyFromPackets([{sources:[],excluded:[rejected]},...packets]);
assert.equal(bad.counts.get(bbc.domain).conflicting,1);
assert.equal(bad.latest.size,1);
assert.ok(rank([bbc],[],good)[0].articles[0].reliability>rank([bbc],[],bad)[0].articles[0].reliability);
assert.equal(rank([bbc],[old],bad)[0].context.length,1);
assert.equal(rank([{...bbc,url:old.url}],[],bad).length,0);
const brief=briefFor(withHistory);
const job=request({keyword:bbc.title,dailyBrief:brief});
assert.deepEqual(request(job).dailyBrief,brief);
assert.match(gatherPrompt(job,'news'),/primary historical record/);
assert.throws(()=>request({...job,keyword:'Other news'}),/mismatch/);
assert.throws(()=>validateBrief({...brief,links:['https://bbc.com.evil.test/news']}),/Invalid/);
assert.throws(()=>validateBrief({...brief,archive:['javascript:alert(1)']}),/Invalid/);

// The idea follows the headline that becomes the video, not one side story.
const truce=[
 story('wsj.com','The Morning Risk Report: U.S. and China Renew Trade Pause for Six Months'),
 story('bbc.com','US and China agree to extend trade truce by six months'),
 story('theguardian.com','US and China agree to extend trade truce for another six months'),
 story('dw.com','US, China extend trade truce by six months amid AI chip tensions')
];
const [pause]=rank(truce);
assert.equal(pause.category,'Thương mại');
assert.match(pause.hook,/agree to stop/);
assert.notEqual(rank([story('bbc.com','Ukraine and Russia trade blame over violations as Christmas truce begins')])[0].category,'Thương mại');
assert.doesNotMatch(pause.title,/Risk Report/);
assert.match(rank([story('bbc.com','Trump says he will sign chip export control bill')])[0].hook,/borders/);
assert.doesNotMatch(rank([story('bbc.com','Trump backs crackdown on Chinese access to advanced chips')])[0].hook,/country on a chip/);
assert.doesNotMatch(rank([story('bbc.com','Nasa shares image of Christmas Tree star cluster')])[0].hook,/hardware/);
assert.doesNotMatch(rank([story('bbc.com','Bangladesh Tightens Security After Leader Vows Return')])[0].hook,/Bangladesh Tightens/);

const dir=fs.mkdtempSync(path.join(os.tmpdir(),'v3-news-'));
try{
 let time=now,calls=0,offline=false;
 const folder=path.join(dir,'projects','AUTO-V3-test','factory');
 fs.mkdirSync(folder,{recursive:true});
 fs.writeFileSync(path.join(folder,'evidence.json'),JSON.stringify(packets[0]));
 const opts={clock:()=>time,fetchNews:async()=>{
  calls++;
  if(offline)throw Error('offline');
  return {observedAt:iso(time),missing:['Unavailable'],items:[bbc]};
 }};
 const desk=dailyDesk(dir,opts);
 await Promise.all([desk.tick(),desk.refresh(),desk.refresh()]);
 assert.equal(calls,1);
 assert.equal(desk.state().events[0].context[0].url,old.url);
 assert.equal(desk.state().events.length,1);
 assert.equal(desk.state().archive,undefined);
 const restarted=dailyDesk(dir,opts);
 await restarted.tick();
 assert.equal(calls,1);
 time+=60000;
 offline=true;
 await restarted.tick();
 assert.equal(calls,2);
 assert.ok(restarted.state().stale);
 assert.equal(restarted.state().lastError,'offline');
 assert.equal(restarted.state().events.length,1);
 time+=300000;
 await restarted.tick();
 assert.equal(calls,2);
 offline=false;
 time+=3600000;
 await restarted.tick();
 assert.equal(calls,3);
 assert.equal(restarted.state().lastError,null);
 assert.ok(!restarted.state().stale);
}finally{fs.rmSync(dir,{recursive:true,force:true})}
console.log('Daily news grouping, scoring, history, handoff and scheduling passed.');
