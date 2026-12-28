import fs from 'node:fs';
import path from 'node:path';
import {insist} from './core.mjs';
import {atomic} from './v3-cache.mjs';
import {youtubeFeed} from './my-channel.mjs';
import {parseChannel} from './research.mjs';

// Videos of the last 30 days that far outran their own channel. The figures are
// the public ones in YouTube's feed of each followed channel: no key, no sign-in.
const HOUR=3600000,DAY=24*HOUR;
const DAYS=30,MIN_VIEWS=50000,MIN_TIMES=3,MIN_PEERS=4,MOST=60;
// The feed lists the 15 newest long videos. Older ones stay in the local file, so
// the usual figure of a channel that publishes daily gets better over time.
const KEEP=60,LIMIT=300;
// The feed often answers with an error for minutes at a time, for any channel.
// One look therefore asks again in rounds, for about a minute and a half at most.
const PAUSES=[1,2,3,4,5,6,8,10,12,15,20].map(s=>s*1000);
const channelId=/^UC[\w-]{22}$/;

// Where the list starts: explainers and animated stories in English that published
// recently. The user adds and removes channels on the page.
export const starters=[
 // History and world affairs
 ['UCNIuvl7V8zACPpTmmNIqP2A','OverSimplified'],
 ['UC22BdTgxefuvUivrjesETjg','History Matters'],
 ['UCP5tjEmvPItGyLhmjdwP7Ww','RealLifeLore'],
 ['UC510QYlOlKNyhy_zdQxnGYw','Simple History'],
 ['UCCODtTcd5M1JavPCOr_Uydg','Extra History'],
 ['UCeUJFQ0D9qs6aVNyUt9fkeQ','The Armchair Historian'],
 ['UCuCuEKq1xuRA0dFQj1qg9-Q','Knowledgia'],
 ['UCMmaBzfCCwZ2KqaBJjkj0fw','Kings and Generals'],
 ['UCol6LjFAUqYyZntAe_1n6-Q','Just a Rock in Space'],
 ['UC-uhvujip5deVcEtLxnW8qg','TLDR News Global'],
 ['UCT3v6vL2H5HK4loLMc8pmCw','VisualPolitik EN'],
 ['UCmGSJVG3mCRXVOP4yZrU1Dw','Johnny Harris'],
 ['UCODHrzPMGbNv67e84WDZhQQ','fern'],
 ['UC8R6Qm8PDTdRgaiSBgrbEDA','Guumble'],
 // Money and technology
 ['UCZ4AMrDcNrfy3X6nsU8-rPg','Economics Explained'],
 ['UCkCGANrihzExmu9QiqZpPlQ','How Money Works'],
 ['UCiBGqUxeTe4AYQyRseSZaKw','MonkeyExplains'],
 ['UCc8q4B1bj-668LMHyNXnTxQ','Economy Media'],
 ['UCrNfRFWnLC3tCy1TnyhVQ7g','Casual Finance'],
 ['UC14Fb2zWTEZklONPXFbLrTQ','Primate Economics'],
 ['UCEVRlkXYhvrtfdqRNvydl3w','TLDR Business'],
 ['UCZRoNJu1OszFqABP8AuJIuw','Logically Answered'],
 ['UC4QZ_LsYcvcq7qOsOhpAX4A','ColdFusion'],
 ['UCNbJjsZ0OR_R9s9oGJEa-_Q','Market Nutshell'],
 ['UC9RM-iSvTu1uPJb8X5yp3EQ','Wendover Productions'],
 ['UCuCkxoKLYO_EQ2GeFtbM_bw','Half as Interesting'],
 ['UCii9ezsUa_mBiSdw0PtSOaw','Hoog'],
 // Science and general explainers
 ['UCsXVk37bltHxD1rDPwtNM8Q','Kurzgesagt'],
 ['UCsooa4yRKGN_zEE8iknghZA','TED-Ed'],
 ['UCeiYXex_fwgYDonaTcSIk6w','MinuteEarth'],
 ['UCH4BNI0-FOK2dMXoFtViWHw','Be Smart'],
 ['UCfdNM3NAhaBOXCafH7krzrA','The Infographics Show'],
 ['UCnwUjPK7dXety-AJ4fNw_RQ','The Paint Explainer'],
 ['UCrGRgs9Ym_VHjs1bSSS3I2g','Karakulya Explains Reality'],
 ['UCvcBIPOuiM7V-y4evjiPvCA','Spawn Point'],
 ['UCr3cBLTYmIK9kY0F_OdFWFQ','Casually Explained'],
 ['UC2J9f0JJcqvb74Z0cwTU4wA','Brainward'],
 // Everyday life and what-if stories
 ['UC_MdOn9MCIysg9gW6U0zrZg','Stick Story'],
 ['UCzOxkGfUTTwffbvs73F_lKw','Hicks Ells'],
 ['UCRwg2HtDFTVAFuxtqd9FExg','Raised Two Ways'],
 ['UCEwbkI91uCLJnbf9Wf67X9w','Headlamp Guy'],
 ['UClSEhME0B8_fEFJMGcWISoQ','Crib To Legend'],
 ['UCfq59PRD-2aZVjKmQydkzbg','GameLOL'],
].map(([id,name])=>({id,name}));

const age=v=>Date.parse(v.observedAt)-Date.parse(v.publishedAt);
// What the other videos of a channel usually get, or null while too few are known.
// An older video had more time to collect views; a newer one counts after a week.
export function usualViews(v,items){
 const at=Date.parse(v.publishedAt),usual=items.filter(p=>p.id!==v.id&&Number.isFinite(p.views)&&(Date.parse(p.publishedAt)<at||age(p)>=7*DAY)).map(p=>p.views).sort((a,b)=>a-b),n=usual.length;
 if(n<MIN_PEERS)return null;
 const typical=(usual[Math.floor((n-1)/2)]+usual[Math.floor(n/2)])/2;
 return typical>0?{typical,peers:n}:null;
}
export function findBreakouts(feeds,now){
 const found=[];
 for(const {id,name,items} of feeds)for(const v of items){
  const at=Date.parse(v.publishedAt);
  if(!(v.views>=MIN_VIEWS)||at>now||now-at>DAYS*DAY)continue;
  const usual=usualViews(v,items);
  if(!usual||v.views<MIN_TIMES*usual.typical)continue;
  found.push({...v,channel:{id,name},...usual,times:v.views/usual.typical,perHour:v.views/Math.max(1,age(v)/HOUR)});
 }
 return found.sort((a,b)=>b.times-a.times).slice(0,MOST);
}

const storeFile=studio=>path.join(studio,'breakouts.local.json');
function load(studio){
 const file=storeFile(studio),empty={added:[],removed:[],missing:[],feeds:{},checkedAt:null};
 return fs.existsSync(file)?{...empty,...JSON.parse(fs.readFileSync(file,'utf8'))}:empty;
}
const followed=s=>[...starters.filter(c=>!s.removed.includes(c.id)),...s.added];
const videos=(s,now)=>findBreakouts(followed(s).map(c=>({...c,items:s.feeds[c.id]?.items??[]})),now);
// The titles on the page, for the Vietnamese lines.
export function breakoutTitles(studio,now=Date.now()){
 try{return videos(load(studio),now).map(v=>v.title)}catch{return []}
}
// Everything the followed channels published, as last seen.
export const savedFeeds=studio=>{const s=load(studio);return {channels:followed(s),feeds:s.feeds}};
// A video missing from the feed's own period was taken down. One older than that
// only left the list.
function merge(old,items,observedAt){
 const seen=items.map(({id,title,publishedAt,views})=>({id,title,publishedAt,views,observedAt}));
 const oldest=Math.min(...seen.map(v=>Date.parse(v.publishedAt)));
 return {observedAt,items:[...seen,...(old?.items??[]).filter(v=>Date.parse(v.publishedAt)<oldest)].slice(0,KEEP)};
}

async function publicPage(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(15000),headers:{'Accept-Language':'en-US,en','User-Agent':'RemotionSimplifiedStudio/1.0'}});
 insist(![400,404].includes(r.status),'Không tìm thấy kênh hoặc video này trên YouTube.');
 insist(r.ok&&new URL(r.url).hostname==='www.youtube.com','YouTube chưa trả lời. Thử lại sau ít phút.');
 return r.text();
}
const plain=s=>s.replace(/&(amp|lt|gt|quot|#39);/g,(_,k)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"}[k]));
// A channel link, an @name, or any video of the channel.
export async function channelOf(link,page=publicPage){
 const text=typeof link==='string'?link.trim():'',help='Dán link kênh hoặc link một video trên YouTube.';
 insist(text&&text.length<=300,help);
 let u;try{u=new URL(/^@[^\s/?#]+$/.test(text)?'https://www.youtube.com/'+text:/^https?:\/\//i.test(text)?text:'https://'+text)}catch{insist(false,help)}
 insist(['www.youtube.com','youtube.com','m.youtube.com','youtu.be'].includes(u.hostname),help);
 const video=u.hostname==='youtu.be'?u.pathname.slice(1):u.pathname==='/watch'?u.searchParams.get('v')??'':/^\/(?:shorts|live|embed)\/([^/]*)/.exec(u.pathname)?.[1];
 let where=u.pathname;
 if(video!==undefined){
  insist(/^[\w-]{11}$/.test(video),help);
  where=new URL(JSON.parse(await page('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent('https://www.youtube.com/watch?v='+video))).author_url).pathname;
 }
 where=/^\/(?:@[^/]+|channel\/UC[\w-]{22}|c\/[^/]+|user\/[^/]+)/.exec(where)?.[0];
 insist(where,help);
 const html=await page('https://www.youtube.com'+where);
 const id=/feeds\/videos\.xml\?channel_id=(UC[\w-]{22})"/.exec(html)?.[1],name=plain(/<meta property="og:title" content="([^"]*)"/.exec(html)?.[1]??'');
 insist(id&&name,'Không đọc được kênh từ trang này. Thử link khác của kênh.');
 return {id,name:name.slice(0,100)};
}

// The list of long videos leaves out Shorts and live streams. When it does not
// answer, the list of all uploads often does, and it marks a Short by its link.
async function longVideos(id){
 try{return {items:parseChannel(await youtubeFeed('playlist_id=UULF'+id.slice(2)),id),whole:true}}catch{
  const xml=await youtubeFeed('channel_id='+id);
  return {items:parseChannel(xml,id).filter(v=>!xml.includes('/shorts/'+v.id)),whole:false};
 }
}
export function breakoutDesk(studio,{feed=longVideos,page=publicPage,clock=Date.now,pauses=PAUSES,changed=()=>{}}={}){
 const read=()=>load(studio),save=s=>atomic(storeFile(studio),s);
 let job=null,queue=[],asked=new Set(),done=0,full=false,tried=-Infinity;
 async function work(){
  for(let round=0;queue.length&&round<=pauses.length;round++){
   if(round)await new Promise(r=>setTimeout(r,pauses[round-1]));
   const batch=queue.splice(0),fresh=[];
   await Promise.all(Array.from({length:6},async()=>{
    while(batch.length){
     const id=batch.shift();
     try{fresh.push({id,...await feed(id)})}catch{queue.push(id)}
    }
   }));
   // Read again: a channel may have been added or removed during the requests.
   const s=read(),observedAt=new Date(clock()).toISOString();
   for(const {id,items,whole} of fresh){
    s.feeds[id]=merge(s.feeds[id],items,observedAt);
    // Mostly Shorts: ask on until there are enough long videos to compare.
    if(!whole&&s.feeds[id].items.length<=MIN_PEERS){queue.push(id);continue}
    done++;s.missing=s.missing.filter(x=>x!==id);
   }
   if(fresh.length)save(s);
  }
  const s=read(),known=new Set(followed(s).map(c=>c.id));
  s.missing=[...new Set([...s.missing,...queue.splice(0)])].filter(id=>known.has(id));
  if(full&&done)s.checkedAt=new Date(clock()).toISOString();
  save(s);
 }
 // A channel asked for during a look joins it.
 function look(ids){
  for(const id of ids)if(!asked.has(id)){asked.add(id);queue.push(id)}
  tried=clock();
  job??=work().finally(()=>{job=null;asked=new Set();done=0;full=false;changed()});
  return job;
 }
 const refresh=()=>{full=true;return look(followed(read()).map(c=>c.id))};
 return {
  state(){
   const s=read();
   return {running:Boolean(job),done,total:asked.size,checkedAt:s.checkedAt,days:DAYS,minTimes:MIN_TIMES,minViews:MIN_VIEWS,
    channels:followed(s).map(c=>({id:c.id,name:c.name,missing:s.missing.includes(c.id)})),videos:videos(s,clock())};
  },
  refresh,
  // Twice a day, and sooner for channels that did not answer.
  tick(){
   const now=clock();if(job||now-tried<HOUR/3)return;
   let s;try{s=read()}catch{return} // The page shows what is wrong with the file.
   if(!s.checkedAt||now-Date.parse(s.checkedAt)>=12*HOUR)refresh().catch(()=>{});
   else if(s.missing.length)look(s.missing).catch(()=>{});
  },
  async follow(link){
   const c=await channelOf(link,page),s=read();
   insist(!followed(s).some(x=>x.id===c.id),'Studio đang theo dõi '+c.name+' rồi.');
   insist(followed(s).length<LIMIT,'Đã đủ '+LIMIT+' kênh. Bỏ bớt kênh cũ trước khi thêm.');
   s.removed=s.removed.filter(id=>id!==c.id);
   if(!starters.some(x=>x.id===c.id))s.added.push(c);
   save(s);look([c.id]).catch(()=>{});
   return c;
  },
  unfollow(id){
   insist(typeof id==='string'&&channelId.test(id),'Kênh không hợp lệ.');
   const s=read();insist(followed(s).some(c=>c.id===id),'Studio không theo dõi kênh này.');
   s.added=s.added.filter(c=>c.id!==id);
   if(starters.some(c=>c.id===id))s.removed.push(id);
   delete s.feeds[id];s.missing=s.missing.filter(x=>x!==id);save(s);
  },
  // For the search in saved titles.
  saved:()=>savedFeeds(studio)
 };
}
