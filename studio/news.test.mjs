import assert from 'node:assert/strict';
import {publishers,publisherFor,reportingOrigin,majorOutlets} from './news.mjs';
import {parseTrends,parseHeadlines,refreshFeed,normalizeEvidence} from './research.mjs';
import {gatherPrompt,validatePacket,verifyPacket} from './v3-research.mjs';
import {request} from './factory-core.mjs';
import {sourceNotes} from './v3-export.mjs';

assert.ok(publishers.length>=300);
const domains=new Set();
for(const p of publishers){
 for(const d of [p.domain,...p.aliases??[]]){
  assert.equal(new URL('https://'+d).hostname,d);
  assert.equal(publisherFor('www.'+d),p);
  assert(!domains.has(d));domains.add(d);
 }
 assert.match(p.country,/^[A-Z]{2}$/);
 assert.match(p.language,/^[a-z]{2}$/);
 assert(p.name&&p.region&&p.category);
 if(p.rss)assert.equal(new URL(p.rss).protocol,'https:');
 if(p.founded)assert.match(p.historyUrl,/^https:\/\//);
}
assert.equal(publisherFor('notreuters.com'),undefined);
assert.equal(publisherFor('apnews.com.example.org'),undefined);
assert.equal(publisherFor('NEWS.BBC.CO.UK.').domain,'bbc.com');
assert.equal(reportingOrigin({url:'https://host.example/news',originDomain:'AP'}),'apnews.com');
const req=request({keyword:'trade',preferredPublisher:'tuoitre.vn'});
assert.deepEqual(request(req),req);
assert.throws(()=>request({keyword:'x',preferredPublisher:'arbitrary.example'}));
const prompt=gatherPrompt(req,'news');
assert(prompt.includes('site:tuoitre.vn')&&prompt.includes('reuters.com')&&prompt.includes('apnews.com'));
assert(!gatherPrompt(req,'channels').includes('apnews.com'));

const now=Date.now(),date=new Date(now).toUTCString();
const rss=(url,at=date)=>'<item><title><![CDATA[A &amp; B]]></title><link>'+url+'</link><pubDate>'+at+'</pubDate></item>';
const url='https://www.bbc.com/news/a',bbc=publisherFor('bbc.com');
const fixture='<rss>'+rss(url+'?utm_source=x')+rss(url)+rss('https://evil.example/story')+rss('http://bbc.com/news/no')+rss(url+'b','2020-01-01')+rss(url+'c','bad')+'</rss>';
assert.deepEqual(parseHeadlines(fixture,bbc,now).map(a=>[a.url,a.title]),[[url,'A & B']]);
// The outlet's teaser arrives as plain text, whatever markup the feed uses.
const teased=d=>parseHeadlines(fixture.replace(/<title>/,'<description>'+d+'</description><title>'),bbc,now)[0]?.summary;
assert.equal(teased('<![CDATA[<a href="x"><img src="y"></a></br>Libya&#039;s  airport&nbsp;reopened&hellip;]]>'),"Libya's airport reopened…");
assert.equal(teased('&lt;p&gt;Hai phi h&amp;agrave;nh gia&lt;/p&gt;'),'Hai phi hành gia');
assert.equal(teased(''),'');assert.ok(teased('word '.repeat(200)).length<=401);
const trend=parseTrends('<rss><item><title>Trade</title><ht:news_item><ht:news_item_url>'+url+'</ht:news_item_url><ht:news_item_title>News</ht:news_item_title></ht:news_item></item></rss>');
assert.equal(trend[0].articles[0].publisher,bbc.name);
assert.equal(normalizeEvidence({url,platform:'News',publisher:'Reuters',observedAt:date,title:'Test',note:'Check'}).publisher,bbc.name);

const originalFetch=globalThis.fetch;
try{
 const seen=[];
 globalThis.fetch=async (feed,options)=>{
  seen.push(feed);
  if(feed===bbc.rss&&options.redirect==='error')return new Response(fixture);
  throw Error('offline');
 };
 const snapshot=await refreshFeed('news','https://evil.example/');
 assert.deepEqual(seen.sort(),publishers.filter(p=>p.rss).map(p=>p.rss).sort());
 assert.equal(snapshot.items.length,1);
 assert.equal(snapshot.missing.length,seen.length-1);
 globalThis.fetch=async()=>{throw Error('offline')};
 await assert.rejects(refreshFeed('news'),/Giữ nguyên/);
}finally{globalThis.fetch=originalFetch}

const article={platform:'News',kind:'reporting',url:'https://www.reuters.com/world/article/',publisher:'Wrong label',title:'Article',eventDate:'unknown',publicationDate:'2026-01-01',observedAt:date,note:'Directly read'};
const packet=(other)=>validatePacket({sources:[article,{...article,...other}],coverage:[{platform:'News',status:'direct',note:'Read'},{platform:'Google',status:'unavailable',note:'Skipped'}]},'news');
const raw={verdicts:['NEWS-1','NEWS-2'].map(sourceId=>({sourceId,status:'corroborated',note:'Checked'})),claims:[{text:'Test fact',kind:'fact',sourceIds:['NEWS-1']}]};
for(const link of ['https://www.reuters.com/','https://www.reuters.com/search/?q=economy','https://news.google.com/rss/articles/test','https://vnexpress.net/rss/the-gioi.rss'])assert.throws(()=>packet({url:link}));
// One article of a major agency is enough, read directly or as a credited reprint, and also when the check only confirmed its statements.
assert.equal(verifyPacket(raw,packet({url:'https://www.reutersagency.com/a'})).claims.length,1);
const small=(a,b={})=>validatePacket({sources:[{...article,url:'https://small-one.example/a',...a},{...article,url:'https://small-two.example/b',...b}],coverage:[{platform:'News',status:'direct',note:'Read'},{platform:'Google',status:'unavailable',note:'Skipped'}]},'news');
const said=structuredClone(raw);said.verdicts[0].status='statement-only';said.verdicts[1].status='unverified';
assert.equal(verifyPacket(said,small({originDomain:'Reuters'})).claims[0].kind,'fact');
assert.throws(()=>verifyPacket(said,small({})),/independently/);
assert.throws(()=>verifyPacket(said,small({url:'https://www.reuters.com/world/article/',kind:'reference'})),/independently/);
said.verdicts[0].status='conflicting';assert.throws(()=>verifyPacket(said,small({originDomain:'Reuters'})),/independently/);
// Other outlets still need a second one, and a shared origin counts once.
assert.equal(verifyPacket(raw,small({})).claims.length,1);
assert.throws(()=>verifyPacket(raw,small({originDomain:'small-two.example'})),/independently/);
assert(majorOutlets.every(d=>publisherFor(d)?.domain===d));
const verified=verifyPacket(raw,packet({url}));
assert.equal(verified.sources[0].publisher,'Reuters');
const notes=sourceNotes({...verified,script:{groups:[{id:'G01',sourceIds:['NEWS-1']}]}},{scenes:[{from:300,audio:[{id:'G01',from:30}]}]});
assert.match(notes,/0:11 G01/);
assert.match(notes,/Published 2026-01-01/);
assert(notes.indexOf('Other reviewed material')<notes.indexOf('NEWS-2'));
console.log('PASS publisher directory, RSS isolation, trend articles, wire credits and timed citations');
