import fs from 'node:fs';
import path from 'node:path';
import {insist} from './core.mjs';
import {atomic,fingerprint} from './v3-cache.mjs';

// Verified research shared between episodes on this computer. Age never makes a
// source true: news is used as it is for an hour, searched again for changes for
// three days, and collected from the start after that. A job that stopped before
// the second pass searches again when its news packet is over a day old.
const hour=3600000,day=24*hour;
export const LIMITS={direct:hour,packet:day,recheck:3*day,lessons:14*day,keep:30*day};
export const stockDir=root=>path.join(root,'studio/prefetch');
const ignored=new Set('the and for from over how what why who when will with amid after before new say says said has have had that this its their they them into about one two just did does was were are not but can could would should explain use using december january february march april may june july august september october november'.split(' '));
export function subject(keyword){
 const words=keyword.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().match(/[\p{L}\d]+/gu)??[];
 return [...new Set(words.filter(w=>w.length>=3&&!ignored.has(w)&&!/^\d+$/.test(w)))].sort();
}
const same=keyword=>keyword.normalize('NFC').toLowerCase().replace(/\s+/g,' ').trim();
// Research depends on the topic alone. Length and humor belong to the writer.
export const researchRequest=req=>({keyword:req.keyword,...(req.preferredPublisher?{preferredPublisher:req.preferredPublisher}:{}),...(req.dailyBrief?{dailyBrief:req.dailyBrief}:{})});
const nameOf=keyword=>fingerprint(same(keyword)).slice(0,24);
export function saveStock(root,entry,now=Date.now()){
 const dir=stockDir(root);fs.mkdirSync(dir,{recursive:true});
 const {hash,...payload}={...entry,checkedAt:entry.checkedAt??entry.collectedAt};
 atomic(path.join(dir,nameOf(entry.request.keyword)+'.stock.json'),{...payload,hash:fingerprint(payload)});
 for(const e of listStock(root))if(now-e.collectedAt>LIMITS.keep)fs.rmSync(e.file,{force:true});
}
export function listStock(root){
 const dir=stockDir(root);if(!fs.existsSync(dir))return [];
 return fs.readdirSync(dir).filter(n=>/^[a-f0-9]{24}\.stock\.json$/.test(n)).flatMap(n=>{
  const file=path.join(dir,n);
  try{
   const {hash,...e}=JSON.parse(fs.readFileSync(file,'utf8'));
   insist(hash===fingerprint(e)&&Number.isFinite(e.collectedAt)&&Number.isFinite(e.checkedAt)&&typeof e.request.keyword==='string'&&
    ['news','social','channels'].every(k=>Array.isArray(e.packets[k].sources))&&Array.isArray(e.verified.claims),'Damaged research entry');
   return [{...e,file}];
  }catch{return []}
 }).sort((a,b)=>b.checkedAt-a.checkedAt);
}
export function findStock(root,req,now=Date.now()){
 const entries=listStock(root).filter(e=>e.collectedAt<=now&&now-e.collectedAt<LIMITS.lessons);
 const exact=entries.find(e=>same(e.request.keyword)===same(req.keyword));
 if(exact&&now-exact.collectedAt<LIMITS.recheck){
  const heard=!req.preferredPublisher||exact.request.preferredPublisher===req.preferredPublisher||exact.verified.sources.some(s=>s.publisherDomain===req.preferredPublisher);
  return {use:!heard?'news':now-exact.checkedAt<LIMITS.direct?'direct':'recheck',entry:exact};
 }
 const words=new Set(subject(req.keyword));
 const related=entries.map(e=>{const other=subject(e.request.keyword),shared=other.filter(w=>words.has(w)).length;return {e,shared,part:shared/Math.max(1,Math.min(other.length,words.size))}})
  .filter(x=>x.shared>=3&&x.part>=.5).sort((a,b)=>b.part-a.part||b.shared-a.shared)[0];
 return related?{use:'related',entry:related.e}:null;
}
