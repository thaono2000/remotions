import fs from 'node:fs';
import path from 'node:path';
import {insist} from './core.mjs';
import {atomic} from './v3-cache.mjs';
import {parseChannel} from './research.mjs';

// Public figures of the user's own channel, read from the same YouTube feed any
// visitor can open. No sign-in, and nothing is ever sent to the channel. The
// channel ID stays in a local file because this repository is public.
const day=t=>new Date(t).toLocaleDateString('sv-SE');
// The feed often answers with an error for minutes at a time, for any channel, so
// a caller that cannot come back later asks more than once.
export async function youtubeFeed(query,tries=1){
 for(;;)try{
  const r=await fetch('https://www.youtube.com/feeds/videos.xml?'+query,{signal:AbortSignal.timeout(12000),redirect:'error',headers:{Accept:'application/atom+xml'}});
  insist(r.ok,'YouTube trả lỗi '+r.status+'. Giữ nguyên số liệu cũ.');
  const xml=await r.text();insist(xml.length<=2*1024*1024,'Feed too large');return xml;
 }catch(e){if(--tries<1)throw e;await new Promise(r=>setTimeout(r,700))}
}
export function myChannel(studio,{feed=id=>youtubeFeed('channel_id='+id,8),clock=Date.now}={}){
 const file=path.join(studio,'my-channel.local.json');
 const load=()=>{
  if(!fs.existsSync(file))return null;
  const c=JSON.parse(fs.readFileSync(file,'utf8'));insist(/^UC[A-Za-z0-9_-]{22}$/.test(c.id),'my-channel.local.json: invalid channel ID');return c;
 };
 const view=c=>{
  if(!c)return {configured:false};
  const before=new Map((c.previous?.items??[]).map(v=>[v.id,v.views]));
  // A video that was not there last time has no earlier figure to compare with.
  const videos=(c.current?.items??[]).map(v=>({...v,gained:Number.isFinite(v.views)&&Number.isFinite(before.get(v.id))?v.views-before.get(v.id):null}));
  return {configured:true,id:c.id,name:c.name??'',observedAt:c.current?.observedAt??null,comparedWith:c.previous?.observedAt??null,videos};
 };
 let running=null;
 return {
  state:()=>view(load()),
  refresh:()=>running??=(async()=>{
   const c=load();insist(c,'Chưa khai báo kênh trong studio/my-channel.local.json');
   const items=parseChannel(await feed(c.id),c.id),current={observedAt:new Date(clock()).toISOString(),items};
   // Compare with the last figures of an earlier day, not of a minute ago.
   const previous=c.current&&day(c.current.observedAt)!==day(clock())?c.current:c.previous??null;
   const next={...c,current,previous};atomic(file,next);return view(next);
  })().finally(()=>{running=null})
 };
}
