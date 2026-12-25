import {insist} from './core.mjs';
import {articlePublisher,publishers,originDomain} from './news.mjs';
export const channels=[
 {id:'UCNIuvl7V8zACPpTmmNIqP2A',name:'OverSimplified',focus:'Animated history',learn:'Cấu trúc nhân quả, hội thoại hài hước, callback và payoff.'},
 {id:'UC22BdTgxefuvUivrjesETjg',name:'History Matters',focus:'Historical questions',learn:'Một câu hỏi rõ ràng, giải thích gọn, loại bỏ đoạn thừa.'},
 {id:'UCP5tjEmvPItGyLhmjdwP7Ww',name:'RealLifeLore',focus:'Geography and world affairs',learn:'Câu hỏi địa lý, bản đồ trực quan, nguyên nhân và hệ quả.'},
 {id:'UCfdNM3NAhaBOXCafH7krzrA',name:'The Infographics Show',focus:'Animated explainers',learn:'Chia khái niệm thành visual beats, dùng hình giải thích.'},
 {id:'UCZ4AMrDcNrfy3X6nsU8-rPg',name:'Economics Explained',focus:'Economics and history',learn:'Giải thích động cơ, nguồn lực và trade-offs bằng ví dụ.'}
];
const platforms=['YouTube','X','Truth Social','Google Trends','News','Primary source','Other'];
function str(v,max,required=false){insist(typeof v==='string'&&v.length<=max&&(!required||v.trim()),'Missing or invalid text');return v.trim()}
export function publicUrl(v){const u=new URL(str(v,2000,true));insist(u.protocol==='https:'&&!u.username&&!u.password,'HTTPS public URL required');return u.href}
function date(v){const s=str(v,40,true);insist(Number.isFinite(Date.parse(s)),'Invalid observation date');return new Date(s).toISOString()}
function integer(v,min,max){insist(Number.isInteger(v)&&v>=min&&v<=max,'Invalid numeric rating');return v}
export function normalizeEvidence(b){insist(platforms.includes(b.platform),'Unknown platform');const url=publicUrl(b.url),press=b.platform==='News'&&articlePublisher(new URL(url));
 return {...(press?{publisher:press.name}:{}),platform:b.platform,url,title:str(b.title,300,true),observedAt:date(b.observedAt),eventDate:str(b.eventDate??'',80),metric:str(b.metric??'',100),note:str(b.note??'',5000,true)}}
export function normalizeTopic(b){
 const evidence=b.evidence??[];insist(Array.isArray(evidence)&&evidence.length<=30,'Invalid evidence');
 const ratings={demand:integer(b.ratings?.demand,1,5),fit:integer(b.ratings?.fit,1,5),longevity:integer(b.ratings?.longevity,1,5),feasibility:integer(b.ratings?.feasibility,1,5),competition:integer(b.ratings?.competition,1,5)};
 return {title:str(b.title,240,true),period:str(b.period,120,true),kind:str(b.kind,80,true),content:str(b.content,30000,true),hook:str(b.hook??'',3000),thumbnail:str(b.thumbnail??'',1000),ratings,evidence:evidence.map(normalizeEvidence)};
}
export function score(t){const r=t.ratings;return Math.round((30*r.demand+25*r.fit+15*r.longevity+20*r.feasibility+10*(6-r.competition))/5)}
export function normalizeStudy(b){
 const c=channels.find(c=>c.id===b.channelId);insist(c,'Unknown research channel');
 const videoUrl=publicUrl(b.videoUrl),u=new URL(videoUrl);insist(['www.youtube.com','youtube.com','youtu.be','m.youtube.com'].includes(u.hostname),'YouTube video URL required');
 const views=b.views===null||b.views===undefined||b.views===''?null:integer(Number(b.views),0,Number.MAX_SAFE_INTEGER);
 const publishedAt=b.publishedAt?date(b.publishedAt):null,observedAt=date(b.observedAt);
 insist(!publishedAt||Date.parse(publishedAt)<=Date.parse(observedAt),'Publication date is after observation');
 return {channelId:c.id,videoUrl,title:str(b.title,300,true),publishedAt,observedAt,views,hook:str(b.hook??'',3000),packaging:str(b.packaging??'',3000),structure:str(b.structure??'',3000),pacing:str(b.pacing??'',3000),humor:str(b.humor??'',3000),visuals:str(b.visuals??'',3000),lesson:str(b.lesson,5000,true),avoid:str(b.avoid??'',3000)};
}
export function viewsPerDay(s){return s.views===null||!s.publishedAt?null:Math.round(s.views/Math.max(1,(Date.parse(s.observedAt)-Date.parse(s.publishedAt))/86400000))}
export function synthesize(studies){return studies.map(s=>({channel:channels.find(c=>c.id===s.channelId)?.name,source:s.videoUrl,lesson:s.lesson,avoid:s.avoid}))}
export function patternLibrary(studies){
 const labels={hook:'Opening hook',packaging:'Title and thumbnail',structure:'Narrative structure',pacing:'Pacing',humor:'Humor and narration',visuals:'Visual explanation'};
 return Object.entries(labels).map(([field,label])=>({field,label,observations:studies.filter(s=>typeof s[field]==='string'&&s[field].trim()).map(s=>({channel:channels.find(c=>c.id===s.channelId)?.name,source:s.videoUrl,note:s[field]}))})).filter(p=>p.observations.length);
}
export function makeBrief(topic,studies=[]){const t=normalizeTopic(topic);return {topic:t.title,period:t.period,content:t.content,hook:t.hook,thumbnail:t.thumbnail,research:{kind:t.kind,editorialScore:score(t),evidence:t.evidence,lessons:synthesize(studies),patterns:patternLibrary(studies),rules:['Original English script, Ryan voice; Vietnamese review only.','Preserve canonical visual style, adapt costumes and assets.','Learn principles, not copied jokes, scripts, audio, thumbnails or artwork.','Verify claims independently; distinguish fact, opinion and hypothetical.','Narration first; semantic beats measured from audio.']}}}
function decode(s){return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(m,k)=>{try{if(k[0]==='#')return String.fromCodePoint(k[1]==='x'?parseInt(k.slice(2),16):Number(k.slice(1)));return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[k]??m}catch{return m}}).trim()}
function headline(raw){
 const accents={acute:'\u0301',grave:'\u0300',circ:'\u0302',tilde:'\u0303',uml:'\u0308'};
 return raw.replace(/&([aeiouyAEIOUY])(acute|grave|circ|tilde|uml);/g,(_,c,key)=>c+accents[key]).normalize('NFC').replace(/\s+/g,' ').trim();
}
// The outlet's own one or two sentences about the article, as plain text.
const marks={nbsp:' ',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“',ndash:'–',mdash:'—',hellip:'…'};
function teaser(raw){
 const text=headline(raw.replace(/<[^>]*>/g,' ').replace(/&(\w+);/g,(m,k)=>marks[k]??m).replace(/&(?:#x[0-9a-f]+|#\d+|amp|quot|apos);/gi,m=>decode(m)));
 return text.length>400?text.slice(0,400).replace(/\s+\S*$/,'')+'…':text;
}
function tag(s,t){const m=s.match(new RegExp('<'+t+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+t+'>','i'));return m?decode(m[1]):''}
function article(link,expected){
 try{
  const u=new URL(publicUrl(link)),press=articlePublisher(u);
  if(!press||(expected&&expected!==press))return;
  u.hash='';
  for(const key of [...u.searchParams.keys()])if(/^utm_|^(fbclid|gclid)$/i.test(key))u.searchParams.delete(key);
  return {url:u.href,publisher:press.name,domain:press.domain};
 }catch{return}
}
export function parseTrends(xml){
 insist(/<rss[\s>]/i.test(xml),'Expected Google Trends RSS');
 return [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)].slice(0,40).map(([,body])=>{
  const articles=[];
  for(const [,item] of body.matchAll(/<ht:news_item>([\s\S]*?)<\/ht:news_item>/gi)){
   const a=article(tag(item,'ht:news_item_url'));
   if(a&&!articles.some(x=>x.url===a.url))articles.push({...a,title:tag(item,'ht:news_item_title')});
   if(articles.length===5)break;
  }
  return {title:tag(body,'title'),traffic:tag(body,'ht:approx_traffic'),publishedAt:tag(body,'pubDate'),url:'https://trends.google.com/trending?geo=US',platform:'Google Trends',...(articles.length?{articles}:{})};
 }).filter(x=>x.title);
}
export function parseHeadlines(xml,press,now){
 insist(/<rss[\s>]/i.test(xml),'Expected RSS');
 const rows=new Map();
 for(const [,body] of xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)){
  const a=article(tag(body,'link'),press),title=headline(tag(body,'title')),time=Date.parse(tag(body,'pubDate'));
  if(!a||!title||!Number.isFinite(time)||time>now+300000||now-time>7*86400000)continue;
  const lead=tag(body,'description').replace(/<[^>]*>/g,' ').trim().slice(0,120);
  const credit=[tag(body,'dc:creator'),tag(body,'author'),tag(body,'source'),
   lead.match(/^(?:[^()]{0,55}\((?:Reuters|AP|AFP)\)|(?:Reuters|AP|AFP)\s*[-:–—])/i)?.[0],
   title.match(/(?:^|[-|–—(])\s*(Reuters|AP|AFP)(?:$|[):])/i)?.[1]].join(' ');
  const wire=credit.match(/\b(?:Reuters|Associated Press|Agence France-Presse|AFP)\b/i)??credit.match(/\bAP\b/i);
  const byline=(tag(body,'dc:creator')||tag(body,'author')).replace(/<[^>]*>/g,'').slice(0,150);
  const row={...a,title:title.slice(0,300),summary:teaser(tag(body,'description')),publishedAt:new Date(time).toISOString(),byline,originDomain:originDomain(wire?.[0])};
  if(!rows.has(a.url)||row.publishedAt>rows.get(a.url).publishedAt)rows.set(a.url,row);
  if(rows.size===100)break;
 }
 return [...rows.values()].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)).slice(0,25);
}
async function headlines(observedAt){
 const feeds=publishers.filter(p=>p.rss),items=[],missing=[];
 let cursor=0;
 async function worker(){
  while(cursor<feeds.length){
   const p=feeds[cursor++];
   try{
    const rows=parseHeadlines(await fetchXml(p.rss),p,Date.parse(observedAt));
    if(rows.length){items.push(...rows);continue}
   }catch{/* Record the outlet and continue with the remaining feeds. */}
   missing.push(p.name);
  }
 }
 await Promise.all(Array.from({length:4},worker));
 insist(items.length,'Không lấy được tin trong 7 ngày qua. Giữ nguyên dữ liệu cũ.');
 return {kind:'news',observedAt,missing,items:items.sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt))};
}
export function parseChannel(xml,id){insist(/<feed[\s>]/i.test(xml),'Expected YouTube Atom feed');return [...xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi)].slice(0,20).map(m=>{const v=tag(m[1],'yt:videoId'),count=m[1].match(/<media:statistics\b[^>]*\bviews=["'](\d+)["']/i);return {channelId:id,id:v,title:tag(m[1],'title'),publishedAt:tag(m[1],'published'),views:count?Number(count[1]):null,url:'https://www.youtube.com/watch?v='+encodeURIComponent(v)}}).filter(v=>/^[A-Za-z0-9_-]{11}$/.test(v.id)&&v.title)}
async function fetchXml(url){const r=await fetch(url,{signal:AbortSignal.timeout(12000),redirect:'error',headers:{Accept:'application/rss+xml, application/atom+xml, application/xml, text/xml','User-Agent':'RemotionSimplifiedStudio/1.0'}});insist(r.ok,'Feed HTTP '+r.status);const reader=r.body.getReader();let total=0,parts=[];try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;insist(total<=2*1024*1024,'Feed too large');parts.push(Buffer.from(value))}}finally{await reader.cancel().catch(()=>{})}return Buffer.concat(parts).toString('utf8')}
export async function refreshFeed(kind,id){const observedAt=new Date().toISOString();if(kind==='news')return headlines(observedAt);if(kind==='trends'){const url='https://trends.google.com/trending/rss?geo=US';return {kind,url,observedAt,items:parseTrends(await fetchXml(url))}}insist(kind==='channel'&&channels.some(c=>c.id===id),'Unsupported feed');const url='https://www.youtube.com/feeds/videos.xml?channel_id='+id;return {kind,id,url,observedAt,items:parseChannel(await fetchXml(url),id)}}
