import fs from 'node:fs';
import path from 'node:path';
import {insist} from './core.mjs';
import {atomic} from './v3-cache.mjs';
import {savedFeeds,usualViews} from './breakouts.mjs';

// The research desk behind the tabs of "Đề tài": which videos stand out, what people
// want to know, and what a niche could bring in. Everything comes from sources that
// anybody may read without a key: YouTube's public feed of each followed channel,
// Google's list of searches of the day, and Wikimedia's count of page views.
// YouTube's search pages are not read and no figure here is made from its API:
// its rules forbid the first, and the second without its permission.
const DAY=86400000,AGENT='StudioTopicResearch/1.0 (automated client)';
const MOST_IDEAS=300,MOST_WORDS=40,FRESH=12*3600000;

// ---- Niches, told by the words of a title. A video can belong to several.
export const niches=[
 ['war','Chiến tranh & quân sự',/\b(wars?|battles?|army|armies|navy|soldiers?|military|weapons?|tanks?|invasion|siege|guns?|nukes?|nuclear)\b/i],
 ['past','Đế chế & thời xưa',/\b(empires?|roman|rome|medieval|kings?|queens?|ancient|vikings?|ottoman|pharaohs?|egypt|dynasty|century|prehistoric|plague|1[0-9]{3}s?)\b/i],
 ['world','Quốc gia & địa chính trị',/\b(countr(y|ies)|nations?|china|chinese|russia|putin|ukraine|iran|israel|europe|germany|india|japan|korea|border|geopolitics?|trump|election|president|midterms)\b/i],
 ['money','Tiền bạc & kinh tế',/\b(money|econom(y|ics|ic)|inflation|debt|bank(s|ing)?|loans?|tax(es)?|rich|wealth|stocks?|trading|bubble|recession|housing|prices?|billion(s|aire|aires)?|million(aire|aires)?|ipo)\b/i],
 ['firms','Công ty & thương hiệu',/\b(compan(y|ies)|brands?|business|netflix|apple|google|tesla|amazon|disney|reddit|zillow|volkswagen|nvidia|openai|anthropic|microsoft|startups?|ceo|corporate|scam|fraud)\b/i],
 ['ai','AI & công nghệ',/\b(ai|a\.i\.|artificial intelligence|robots?|chatgpt|chips?|software|internet|computers?|algorithm|hackers?|dark web|website|app|apps|technology)\b/i],
 ['space','Vũ trụ & vật lý',/\b(space|universe|planets?|moon|mars|stars?|black holes?|atoms?|physics|quantum|gravity|galaxy|dimensions?|absolute zero|light speed)\b/i],
 ['nature','Động vật & tự nhiên',/\b(animals?|birds?|sharks?|insects?|mosquito(es)?|dinosaurs?|ocean|sea|volcano(es)?|earthquakes?|climate|weather|trees?|forests?|species|evolution)\b/i],
 ['body','Cơ thể & sức khỏe',/\b(body|brains?|hearts?|sleep|disease|virus|blood|cancer|doctors?|health|dying|death|pain|drugs?|hearts)\b/i],
 ['mind','Tâm lý & đời sống',/\b(psychology|parents?|dads?|moms?|kids?|relationship|introverts?|habits?|life|lonely|love|happiness|personality|charisma|school|jobs?)\b/i],
 ['whatif','Giả định (what if)',/\bwhat if\b|\bif you (were|could|lived|had)\b|\byou were born\b/i],
 ['survive','Sinh tồn & thảm họa',/\b(surviv(e|al|ing|ed)|disasters?|deadliest|extreme|escape|trapped|crash|sink|sinking|buried|collapse)\b/i],
 ['dark','Bí ẩn & tội phạm',/\b(myster(y|ies|ious)|secrets?|crimes?|killers?|murder|scary|horror|legend|cult|mafia|cartel|prison|heist|spy|spies|cia|dark)\b/i],
 ['lists','Giải thích & xếp hạng',/\bexplained\b|^every\b|^(top )?\d+ |\btypes of\b|\branked\b/i]
].map(([id,name,test])=>({id,name,test}));
const nichesOf=title=>niches.filter(n=>n.test.test(title)).map(n=>n.id);

// ---- Shapes of a title. How far such videos ran past their own channel says more
// than their views, which mostly tell how large the channel is.
export const shapes=[
 ['why','Why … (Vì sao …)',/^why\b/i],['how','How … (Cách / Bằng cách nào …)',/^how\b/i],['whatif','What if … (Chuyện gì xảy ra nếu …)',/^what if\b/i],
 ['question','Kết thúc bằng câu hỏi',/\?\s*$/],['explained','… explained (giải thích)',/\bexplained\b/i],['every','Every … (Mọi loại …)',/^every\b/i],
 ['number','Mở đầu bằng con số',/^(top )?\d/i],['most','So sánh nhất: worst, deadliest, biggest …',/\b(most|worst|best|greatest|biggest|largest|[a-z]{3,}iest)\b/i],
 ['versus','A vs B (đối đầu)',/\bvs\.?\b/i],['nobody','Nobody, never, nothing (phủ định mạnh)',/\b(no one|nobody|never|nothing|isn.t|wasn.t|can.t)\b/i],
 ['fall','Sụp đổ, khủng hoảng, kết thúc',/\b(crisis|collapse|collapsed|fall of|decay|killed|dying|dead|the end|loser|worse|broke|failed?)\b/i],
 ['you','Đặt người xem vào chuyện: you, your',/\byou(r|rself)?\b/i],['whothat','The … who / that … (Người đã …)',/^the .+ (who|that)\b/i]
].map(([id,name,test])=>({id,name,test}));

const middle=list=>{const s=list.filter(Number.isFinite).sort((a,b)=>a-b),n=s.length;return n?(s[Math.floor((n-1)/2)]+s[Math.floor(n/2)])/2:null};
export function videoPool({channels,feeds},now){
 return channels.flatMap(c=>{
  const items=feeds[c.id]?.items??[],order=items.filter(v=>Number.isFinite(v.views)).sort((a,b)=>b.views-a.views);
  return order.filter(v=>Date.parse(v.publishedAt)<=now).map(v=>{
   const usual=usualViews(v,items),days=Math.max(1,(Date.parse(v.observedAt)-Date.parse(v.publishedAt))/DAY);
   return {id:v.id,title:v.title,channelId:c.id,channel:c.name,views:v.views,publishedAt:v.publishedAt,observedAt:v.observedAt,perDay:Math.round(v.views/days),
    typical:usual?.typical??null,times:usual?Math.round(v.views/usual.typical*10)/10:null,rank:order.indexOf(v)+1,of:order.length,niches:nichesOf(v.title),shapes:shapes.filter(s=>s.test.test(v.title)).map(s=>s.id)};
  });
 });
}
export const STANDS_OUT=3;
const group=(rows,now)=>{
 const measured=rows.filter(v=>v.times!==null),owners=new Set(rows.map(v=>v.channelId));
 return {videos:rows.length,recent:rows.filter(v=>now-Date.parse(v.publishedAt)<=90*DAY).length,channels:owners.size,views:middle(rows.filter(v=>Date.parse(v.observedAt)-Date.parse(v.publishedAt)>=7*DAY).map(v=>v.views)),
  perDay:middle(rows.map(v=>v.perDay)),times:middle(measured.map(v=>v.times)),out:measured.filter(v=>v.times>=STANDS_OUT).length,measured:measured.length};
};
const best=(rows,n)=>rows.filter(v=>v.times!==null).sort((a,b)=>b.times-a.times).slice(0,n).map(v=>v.id);
export function summary(pool,channels,now){
 return {
  niches:niches.map(({id,name})=>{const rows=pool.filter(v=>v.niches.includes(id));return {id,name,...group(rows,now),best:best(rows,3)}}).filter(n=>n.videos),
  // A shape needs several videos of several channels before it says anything.
  shapes:shapes.map(({id,name})=>{const rows=pool.filter(v=>v.shapes.includes(id));return {id,name,...group(rows,now),best:best(rows,3)}}).filter(s=>s.measured>=8&&s.channels>=3).sort((a,b)=>b.times-a.times),
  channels:channels.map(c=>{const rows=pool.filter(v=>v.channelId===c.id),count=new Map();for(const v of rows)for(const n of v.niches)count.set(n,(count.get(n)??0)+1);
   return {id:c.id,name:c.name,...group(rows,now),month:rows.length?rows.filter(v=>now-Date.parse(v.publishedAt)<=30*DAY).length:null,best:best(rows,1),niches:[...count].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([n])=>n)}})
 };
}

// ---- What people want to know

export const editions=[['en','Tiếng Anh'],['vi','Tiếng Việt'],['fr','Tiếng Pháp'],['de','Tiếng Đức'],['es','Tiếng Tây Ban Nha'],['ja','Tiếng Nhật'],['ko','Tiếng Hàn'],['pt','Tiếng Bồ Đào Nha'],['hi','Tiếng Hindi']];
export const countries=[['US','Mỹ'],['GB','Anh'],['VN','Việt Nam'],['CA','Canada'],['AU','Úc'],['IN','Ấn Độ'],['FR','Pháp'],['DE','Đức'],['ES','Tây Ban Nha'],['JP','Nhật Bản'],['KR','Hàn Quốc'],['BR','Brazil']];
const norm=s=>s.normalize('NFC').toLowerCase().replace(/\s+/g,' ').trim();
const words=s=>norm(s).match(/[\p{L}\p{M}\d]+/gu)??[];
const about=(title,word)=>{const own=words(title);return words(word).every(w=>own.some(o=>o===w||w.length>3&&(o===w+'s'||o+'s'===w)))};
const mean=list=>list.length?list.reduce((a,b)=>a+b,0)/list.length:null;
const change=(a,b)=>a===null||!(b>0)?null:Math.round((a/b-1)*100);
// `daily` ends with the last full day. A day without a count had no readers, or
// the page did not exist yet: leading days without one are left out. A series that
// ended days before `today` says nothing about now.
export function interest(start,daily,today=null){
 const n=daily.length,fresh=today===null||today-(Date.parse(start)+n*DAY)<=3*DAY,last=(days,skip=0)=>fresh&&n>=days+skip?mean(daily.slice(n-days-skip,n-skip)):null,now30=last(30),first=Date.parse(start);
 let peak=null;for(let i=0;i+7<=n;i+=1){const v=mean(daily.slice(i,i+7));if(!peak||v>peak.views)peak={views:Math.round(v),from:new Date(first+i*DAY).toISOString().slice(0,10)}}
 const months=Array.from({length:12},()=>[]);if(n>=730)daily.forEach((v,i)=>months[new Date(first+i*DAY).getUTCMonth()].push(v));
 const all=mean(daily);
 return {now:now30===null?null:Math.round(now30),year:fresh&&n>=365?Math.round(last(365)):null,all:all===null?null:Math.round(all),week:change(last(7),last(7,7)),month:change(now30,last(30,30)),lastYear:fresh&&n>=395?change(now30,last(30,365)):null,peak,
  season:n>=730&&all>0?months.map(m=>Math.round(mean(m)/all*100)):null};
}
export const demandOf=perDay=>perDay===null?null:Math.max(0,Math.min(100,Math.round(20*Math.log10(perDay+1))));
// A suggestion, not a measurement: how many want to know, whether it grows, and
// how much the followed channels have already made of it in 90 days.
export function chance({now,month},recent){ // `recent` null: not known, so the other two parts count alone
 const demand=demandOf(now);if(demand===null)return null;
 const grows=Math.max(0,Math.min(100,50+(month??0)/2));
 return Math.round(recent===null?.75*demand+.25*grows:.6*demand+.2*grows+.2*Math.max(0,100-20*recent));
}
// The titles are English, so a word in another language finds nothing in them: that is
// not the same as nobody having made it.
function onDesk(pool,word,now,lang='en'){
 if(lang!=='en'||!pool.length)return {videos:null,recent:null,recentChannels:null,top:null,ids:[]};
 const rows=pool.filter(v=>about(v.title,word)),g=group(rows,now),views=new Map();for(const v of rows)views.set(v.channelId,(views.get(v.channelId)??0)+v.views);
 const total=rows.reduce((n,v)=>n+v.views,0);
 return {...g,recentChannels:new Set(rows.filter(v=>now-Date.parse(v.publishedAt)<=90*DAY).map(v=>v.channelId)).size,top:total?Math.round(Math.max(...views.values())/total*100):null,ids:rows.sort((a,b)=>b.views-a.views).slice(0,8).map(v=>v.id)};
}
const decode=s=>s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&(amp|lt|gt|quot|apos|#39);/g,(_,k)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",'#39':"'"}[k])).replace(/[\p{C}<>]/gu,' ').trim();
const field=(xml,name)=>decode(new RegExp('<'+name+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+name+'>','i').exec(xml)?.[1]??'');
export function parseHot(xml){
 insist(/<rss[\s>]/i.test(xml),'Google Trends chưa trả lời. Thử lại sau ít phút.');
 return [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)].slice(0,40).map(([,x])=>({word:field(x,'title').slice(0,100),traffic:field(x,'ht:approx_traffic').slice(0,20),since:Date.parse(field(x,'pubDate'))||null,news:field(x,'ht:news_item_title').slice(0,240),press:field(x,'ht:news_item_source').slice(0,80)})).filter(x=>x.word);
}

// ---- What it could bring in. The user's own assumptions, kept as given.
const moneyFields={rpm:[0,200,3],perMonth:[1,60,4],hours:[.5,300,6],minutes:[.2,120,4],share:[.01,100,1],subsPer1000:[0,200,5],subs:[0,1e9,0],watched:[0,1e9,0]};
export const RULE={from:'2027-02-01',subs:1000,hours:8000,shorts:20e6,source:'https://support.google.com/youtube/answer/12843009'};
export const assumed=()=>Object.fromEntries(Object.entries(moneyFields).map(([k,[,,v]])=>[k,v]));
export function moneyFrom(b){
 return Object.fromEntries(Object.entries(moneyFields).map(([k,[min,max]])=>{const v=typeof b?.[k]==='number'?b[k]:NaN;insist(v>=min&&v<=max,'Kiểm tra lại các con số: mỗi ô có giới hạn riêng.');return [k,v]}));
}

const idea=(b,known)=>{
 const text=(v,max)=>typeof v==='string'?v.replace(/[\p{C}<>]/gu,' ').trim().slice(0,max):'';
 if(b.video){const v=known.find(x=>x.id===b.video);insist(v,'Không thấy video này trong kho.');return {kind:'video',id:v.id,title:v.title,channel:v.channel,views:v.views,times:v.times}}
 const title=text(b.title,160);insist(title,'Ghi ý tưởng trước khi lưu.');return {kind:'note',id:'n'+Date.now().toString(36),title};
};

const storeFile=studio=>path.join(studio,'finder.local.json');
function load(studio){
 const empty={ideas:[],hidden:[],words:{},hot:{},money:null},kind=x=>Array.isArray(x)?'list':x===null?'none':typeof x;let s;
 try{s=JSON.parse(fs.readFileSync(storeFile(studio),'utf8'))}catch(e){return e.code==='ENOENT'?empty:{...empty,broken:true}}
 return Object.fromEntries(Object.entries(empty).map(([k,v])=>[k,k==='money'?kind(s?.[k])==='object'?s[k]:v:kind(s?.[k])===kind(v)?s[k]:v]));
}
// The English titles somebody may judge on the page, for the Vietnamese lines:
// what stood out most, saved ideas and hot searches. The rest stays English, so the
// small model is not asked about hundreds of ordinary videos.
export function deskTitles(studio,now=Date.now()){
 try{
  const s=load(studio),rows=videoPool(savedFeeds(studio),now).filter(v=>v.times>=STANDS_OUT);
  return [...s.ideas.filter(i=>i.kind==='video').map(i=>i.title),...Object.values(s.hot).filter(h=>h.geo!=='VN').flatMap(h=>h.items.flatMap(x=>[x.word,x.news])),...rows.sort((a,b)=>b.times-a.times).slice(0,180).map(v=>v.title)].filter(Boolean);
 }catch{return []}
}

export function finderDesk(studio,{saved=()=>savedFeeds(studio),clock=Date.now,request=fetch,changed=()=>{}}={}){
 const read=()=>load(studio),save=({broken,...s})=>{
  // An unreadable file is set aside, not written over.
  if(broken)fs.renameSync(storeFile(studio),storeFile(studio)+'.broken-'+clock());
  atomic(storeFile(studio),s);
 };let line=Promise.resolve();
 const pool=()=>videoPool(saved(),clock());
 async function load1(url,{json=true,missing=false}={}){
  let r;try{r=await request(url,{headers:{'user-agent':AGENT},redirect:'error',signal:AbortSignal.timeout(20000)})}catch{insist(false,'Nguồn số liệu chưa trả lời. Kiểm tra mạng rồi thử lại.')}
  if(missing&&r.status===404)return null;
  insist(r.status!==429,'Nguồn số liệu đang giới hạn lượt hỏi. Đợi vài phút rồi thử lại.');insist(r.ok,'Nguồn số liệu trả lỗi '+r.status+'. Thử lại sau.');
  return json?r.json():r.text();
 }
 const wiki=async(lang,more)=>{const x=await load1('https://'+lang+'.wikipedia.org/w/api.php?'+new URLSearchParams({action:'query',format:'json',formatversion:'2',...more}));insist(!x?.error,'Wikipedia đang bận. Đợi vài phút rồi thử lại.');return x};
 async function look(word,lang){
  const s=read(),key=lang+':'+word,old=s.words[key];if(old&&!old.partial&&clock()-Date.parse(old.at)<FRESH)return old;
  const page=(await wiki(lang,{list:'search',srsearch:word,srlimit:'1',srprop:''}))?.query?.search?.[0]?.title;
  const found={word,lang,at:new Date(clock()).toISOString(),page:page??null,start:null,daily:[],related:[]};
  if(page){
   const stamp=t=>new Date(t).toISOString().slice(0,10).replaceAll('-',''),end=Math.floor(clock()/DAY)*DAY-DAY,from=end-(5*365)*DAY;
   const x=await load1('https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/'+lang+'.wikipedia/all-access/user/'+encodeURIComponent(page.replaceAll(' ','_'))+'/daily/'+stamp(from)+'/'+stamp(end),{missing:true});
   const seen=(x?.items??[]).map(i=>[Date.UTC(+i.timestamp.slice(0,4),+i.timestamp.slice(4,6)-1,+i.timestamp.slice(6,8)),i.views]).filter(([t,v])=>Number.isFinite(t)&&Number.isFinite(v));
   if(seen.length){const by=new Map(seen),first=seen[0][0],to=seen.at(-1)[0];found.start=new Date(first).toISOString().slice(0,10);for(let t=first;t<=to;t+=DAY)found.daily.push(by.get(t)??0)}
   const near=await wiki(lang,{generator:'search',gsrsearch:'morelike:'+page,gsrlimit:'12',prop:'pageviews',pvipdays:'30'}).catch(()=>null);
   if(!near)found.partial=true;
   found.related=(near?.query?.pages??[]).sort((a,b)=>(a.index??0)-(b.index??0)).map(p=>{const v=Object.values(p.pageviews??{}).filter(Number.isFinite);return {word:p.title,perDay:v.length?Math.round(mean(v)):null,week:v.length>=21?change(mean(v.slice(-7)),mean(v.slice(-14,-7))):null}});
  }
  // Read again: something else may have been saved during the requests.
  const next=read();next.words[key]=found;for(const k of Object.entries(next.words).sort((a,b)=>b[1].at.localeCompare(a[1].at)).slice(MOST_WORDS).map(([k])=>k))delete next.words[k];save(next);
  return found;
 }
 const wordView=(f,rows,now)=>{const i=f.start?interest(f.start,f.daily,now):null,desk=onDesk(rows,f.word,now,f.lang);return {...f,interest:i,demand:i?demandOf(i.now):null,desk,score:i?chance(i,desk.recent):null,related:f.related.map(r=>({...r,recent:onDesk(rows,r.word,now,f.lang).recent}))}};
 return {
  state(){
   const s=read(),source=saved(),now=clock(),rows=videoPool(source,now);
   return {videos:rows,...summary(rows,source.channels,now),ideas:s.ideas,hidden:s.hidden,hot:Object.keys(s.hot)[0]??'US',money:s.money??assumed(),ownMoney:!!s.money,rule:RULE,editions,countries,standsOut:STANDS_OUT,
    library:Object.values(s.words).sort((a,b)=>b.at.localeCompare(a.at)).map(f=>({word:f.word,lang:f.lang,at:f.at,page:f.page,now:f.start?interest(f.start,f.daily,now).now:null}))};
  },
  async hot(geo){
   insist(countries.some(([c])=>c===geo),'Chọn một nước trong danh sách.');
   const old=read().hot[geo];if(old&&clock()-old.time<30*60000)return old;
   const x={geo,time:clock(),items:parseHot(await load1('https://trends.google.com/trending/rss?geo='+geo,{json:false}))},s=read();
   s.hot=Object.fromEntries([[geo,x],...Object.entries(s.hot).filter(([g])=>g!==geo)].slice(0,3));save(s);changed();return x;
  },
  // One question after the other: these are free services for everybody.
  keywords(b){
   const list=[...new Set((typeof b.words==='string'?b.words:'').slice(0,600).split(/[\n,]/).map(norm).filter(Boolean))];
   insist(list.length&&list.length<=5&&list.every(w=>w.length<=100&&words(w).length),'Nhập 1–5 từ khóa, cách nhau bằng dấu phẩy.');insist(editions.some(([l])=>l===b.lang),'Chọn một ngôn ngữ trong danh sách.');
   const run=line.catch(()=>{}).then(async()=>{const found=[];for(const w of list)found.push(await look(w,b.lang));const rows=pool(),now=clock();return {lang:b.lang,words:found.map(f=>wordView(f,rows,now))}});
   line=run;return run;
  },
  idea(b){
   const s=read();
   if(b.remove){insist(s.ideas.some(x=>x.id===b.remove),'Không thấy ý tưởng này.');s.ideas=s.ideas.filter(x=>x.id!==b.remove)}
   else{const x=idea(b,b.video?pool():[]);insist(!s.ideas.some(i=>i.id===x.id),'Ý tưởng này đã lưu rồi.');insist(s.ideas.length<MOST_IDEAS,'Sổ đã đủ '+MOST_IDEAS+' ý tưởng. Xóa bớt trước.');s.ideas.unshift({...x,at:new Date(clock()).toISOString()})}
   save(s);changed();return {ideas:s.ideas};
  },
  hide(b){
   insist(typeof b.id==='string'&&/^[\w-]{11}$/.test(b.id),'Video không hợp lệ.');
   const s=read();s.hidden=b.hide===false?s.hidden.filter(x=>x!==b.id):[...new Set([...s.hidden,b.id])].slice(-2000);save(s);return {hidden:s.hidden};
  },
  money(b){const s=read();s.money=moneyFrom(b);save(s);return {money:s.money}}
 };
}
