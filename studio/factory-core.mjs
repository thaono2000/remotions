import {insist,safeId,validateScript} from './core.mjs';
import {validateBrief} from './daily-news.mjs';
import {preferredDomain,outlet} from './news.mjs';
export const PLATFORMS=['Google','YouTube','X','TikTok','Truth Social','Reddit','News'];
export const APPROVAL_TEXT='I reviewed the complete script, actual artwork, Ryan audio, visual preview and rights, and approve production of this exact package.';
const text=(s,max)=>{insist(typeof s==='string'&&s.trim()&&s.length<=max,'Missing or excessive text');return s.trim()};
export function request(b){
 const dailyBrief=b.dailyBrief?validateBrief(b.dailyBrief):null;
 insist(!dailyBrief||dailyBrief.title.trim()===b.keyword.trim(),'Daily brief keyword mismatch');
 return {engineVersion:3,...(dailyBrief?{dailyBrief}:{}),...(b.preferredPublisher?{preferredPublisher:preferredDomain(b.preferredPublisher)}:{}),keyword:text(b.keyword,300),minutes:[.75,5,8,12,15,20].includes(Number(b.minutes))?Number(b.minutes):5,humor:['light','balanced','high'].includes(b.humor)?b.humor:'balanced',language:'English',reviewLanguage:'Vietnamese',voice:'Ryan',format:'16:9',market:'US',platforms:PLATFORMS};
}
export function validateDraft(d,catalog){
 insist(d&&typeof d==='object','Draft object required');
 text(d.title,240);text(d.period,120);text(d.summary,6000);text(d.description,6000);text(d.thumbnailConcept,1000);
 insist(Array.isArray(d.sources)&&d.sources.length>=2&&d.sources.length<=40,'Need at least two dated sources');
 const ids=new Set(),hosts=new Set(),citable=new Set();
 for(const s of d.sources){safeId(s.id);insist(!ids.has(s.id),'Duplicate source ID');ids.add(s.id);if(s.verification?.status!=='metadata-only')citable.add(s.id);
 const u=new URL(s.url);insist(u.protocol==='https:'&&!u.username&&!u.password,'Public HTTPS source required');hosts.add(outlet(s.url));
 text(s.title,500);text(s.note,5000);text(s.publisher,300);insist(Number.isFinite(Date.parse(s.observedAt)),'Missing observation date');text(s.eventDate,120);
 insist(PLATFORMS.includes(s.platform),'Unknown source platform');insist(['primary','reporting','social','reference'].includes(s.kind),'Invalid source kind');
 }
 insist(hosts.size>=2&&d.sources.some(s=>s.kind==='primary'||s.kind==='reporting'),'Independent corroboration and factual source needed');
 insist(Array.isArray(d.coverage)&&d.coverage.length===PLATFORMS.length&&PLATFORMS.every(p=>d.coverage.filter(x=>x.platform===p).length===1),'Record coverage for every platform');
 for(const c of d.coverage){insist(['indexed','direct','unavailable'].includes(c.status),'Invalid coverage');text(c.note,1500);if(c.status!=='unavailable')insist(d.sources.some(s=>s.platform===c.platform),'Coverage without source')}
 const groups=validateScript(d.script);insist(groups.length<=80,'Too many narration groups');
 insist(/^What[—–-]\s*WHAT\?!/i.test(groups[0].en)&&/let['’]s cure that brain rot\b/i.test(groups[0].en),'Missing signature');
 if(d.script.story)insist(/^What—WHAT\?!/.test(groups[0].en)&&/Alright, let['’]s cure that brain rot\./.test(groups[0].en),'Keep the exact What—WHAT?! and Alright signature');
 for(const g of groups){text(g.en,3500);text(g.vi,4500);text(g.direction,1200);insist(Array.isArray(g.sourceIds)&&g.sourceIds.length&&g.sourceIds.every(x=>citable.has(x)),'Every group requires source references')}
 insist(Array.isArray(d.lessons)&&d.lessons.length<=20,'Channel lessons required (empty if unavailable)');
 for(const l of d.lessons){insist(ids.has(l.sourceId),'Channel lesson lacks source');text(l.lesson,1500);text(l.limit,1000)}
 insist(Array.isArray(d.assets)&&d.assets.length<=35,'Invalid missing asset list');
 const known=new Map(catalog.map(a=>[a.id,a]));
 for(const a of d.assets){safeId(a.id);insist(!known.has(a.id),'Duplicate asset '+a.id);insist(['character-cutout','background','prop'].includes(a.category),'Unsupported generated asset type');text(a.prompt,3000);
 insist(known.has(a.referenceId),'Missing actual reference '+a.referenceId);
 if(a.category==='character-cutout'){safeId(a.identity);safeId(a.pose);insist(a.identity!=='news-host','Reuse approved Host; never regenerate it');insist(['M-meme-cutout','R-illustrated','M-large-head'].includes(a.styleFamily),'Wrong style');const ref=known.get(a.referenceId);insist(ref.category==='character-cutout'||ref.category==='scene-composite'||ref.category==='scene-derived','Wrong reference category');if(ref.identity===a.identity)insist(ref.styleFamily===a.styleFamily,'Identity family drift')}
 known.set(a.id,a);
 }
 insist(Array.isArray(d.scenes)&&d.scenes.length>0&&d.scenes.length<=80,'Missing scenes');
 const sequence=d.scenes.flatMap(s=>s.groups.map(g=>g.id));insist(JSON.stringify(sequence)===JSON.stringify(groups.map(g=>g.id)),'Scene group order must match narration');
 for(const s of d.scenes)for(const g of s.groups){insist(Array.isArray(g.beats)&&g.beats.length&&g.beats.length<=20&&g.beats[0].phrase==='','First beat starts at 0');for(const b of g.beats){text(b.meaning,500);insist(typeof b.phrase==='string'&&b.phrase.length<=180,'Invalid speech anchor');insist(known.has(b.background),'Missing background');for(const a of b.actors??[]){insist(known.has(a.asset),'Missing actor');if(a.pose)insist(known.has(a.pose.asset),'Missing pose')}for(const p of [...(b.props??[]),...(b.overlays??[])])insist(known.has(p.asset),'Missing prop/overlay');insist(b.motion&&Array.isArray(b.motion.actions),'Missing V3 semantic motion actions');for(const a of b.motion.actions){if(a.kind==='pose'||a.kind==='interaction')insist(known.has(a.asset),'Missing motion pose');if(a.kind==='walk')insist(Array.isArray(a.assets)&&a.assets.every(id=>known.has(id))&&known.has(a.endAsset),'Missing walk artwork')}}}
 const first=d.scenes[0].groups[0].beats[0];insist((first.actors??[]).some(a=>catalog.some(x=>x.id===a.asset&&x.identity==='news-host')),'Signature must use actual approved Host');
 if(d.script.story){
  insist(first.motion.template==='signature'&&first.actors.some(a=>a.role==='host'&&known.get(a.asset).identity==='news-host'),'Start with canonical host in signature');
  for(const s of d.scenes)for(const g of s.groups)for(const b of g.beats)for(const a of b.actors??[]){
   insist((a.role==='host')===(known.get(a.asset).identity==='news-host'),'Reserve host role for the approved presenter in '+g.id);
  }
 }
 return d;
}
export function tokens(s){return s.toLowerCase().replace(/[’']/g,'').match(/[\p{L}\p{N}]+/gu)??[]}
export function speechAnchors(beats,words,duration){
 insist(Array.isArray(words)&&words.length&&duration>0,'Actual word timing required');
 const ts=words.flatMap(w=>{insist(Number.isFinite(w.start)&&w.start>=0&&w.start<duration+.15,'Invalid word time');return tokens(w.word).map(token=>({token,start:w.start}))});
 let cursor=0,last=0;
 return beats.map((b,i)=>{let at=0;if(i){const needle=tokens(b.phrase);insist(needle.length,'Missing anchor phrase');let found=-1;for(let k=cursor;k<=ts.length-needle.length;k++){if(needle.every((t,j)=>ts[k+j].token===t)&&Math.round(ts[k].start*30)>Math.round(last*30)){found=k;break}}
 insist(found>=0,'Anchor not found in actual narration: '+b.phrase);at=ts[found].start;cursor=found+needle.length;last=at;
 }insist(at<duration,'Anchor exceeds narration');const {phrase,...rest}=b;return {...rest,at};});
}
export function buildBoard(d,align,audio){
 return {scenes:d.scenes.map(s=>({...s,groups:s.groups.map(g=>{
  const beats=speechAnchors(g.beats,align[g.id],audio[g.id].samples/24000);
  // The shared legacy planner checks a top-left rectangle. V3 resolves the
  // actual floor/hand positions after loading the measured pose anchors.
  return {...g,beats:beats.map(b=>({...b,props:(b.props??[]).map(p=>{
   if(p.heldBy!==undefined)return {...p,x:0,y:0};
   if(p.floor!==undefined)return {...p,y:0};
   return p;
  })}))};
 })}))};
}
export function approveReview(expected,received,confirmed){insist(confirmed===true&&typeof expected==='string'&&/^[a-f0-9]{64}$/.test(expected)&&received===expected,'Review changed or explicit approval missing');return true}
