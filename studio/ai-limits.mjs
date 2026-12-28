import fs from 'node:fs';
import path from 'node:path';
import {returnsAt} from './web/ai-time.mjs';
import {atomic} from './v3-cache.mjs';

// Claude and ChatGPT each have their own allowance. When one is used up, the
// other one answers until it is back. Every worker is its own process, so what
// is known about a used-up allowance is kept in a small file.
const LIMITS=path.join(import.meta.dirname,'ai-limits.local.json'),hour=3600000;
// The programs say it in several ways: a limit, no credits left, or no picture.
const limit=/(?:(?:Claude|Codex|GPT image) failed or [^.\n]*(?:allowance|quota)[^\n]*\b(?:limit|out of credits)\b|GPT must return exactly one PNG[^\n]*\busage limit\b)[^\n]*/i;
export const limitReached=e=>limit.test(e?.message??String(e));
// When the allowance returns, or null when the message names no time to come.
export function backAt(message,failedAt=Date.now()){
 const said=limit.exec(String(message))?.[0];if(!said)return null;
 return returnsAt(said,new Date(failedAt))?.getTime()??null;
}
const who=c=>c.agentProvider==='claude'?'claude':'codex';
// What is still used up. It is asked again after six hours at the latest, since
// an allowance can come back early.
export function activeLimits(file=LIMITS,now=Date.now()){
 let all={};try{all=JSON.parse(fs.readFileSync(file,'utf8'))}catch{/* Nothing is used up. */}
 return Object.fromEntries(Object.entries(all).filter(([,x])=>x.until>now));
}
export const clearLimits=(file=LIMITS)=>fs.rmSync(file,{force:true});
function remember(file,name,message,now){
 const back=backAt(message,now),until=Math.min(back>now?back:now+hour/2,now+6*hour);
 atomic(file,{...activeLimits(file,now),[name]:{until,back:back>now?back:null,message}});
}
// Asks the chosen AI, or its backup while the allowance of the chosen one is used
// up. Any other failure is passed on: a second AI would not mend it.
export function withBackup(c,ask,{file=LIMITS,now=Date.now}={}){
 if(!c.backup)return ask(c);
 const known=activeLimits(file,now()),used=[];
 for(const x of [c,c.backup]){
  const name=who(x);
  if(known[name]){used.push({message:known[name].message,back:known[name].back});continue}
  try{return ask(x)}
  catch(e){
   // A backup that is not set up on this computer leaves the first problem as it was.
   if(!limitReached(e)){if(used.length&&/\blogin\b|One-time setup/.test(e.message))break;throw e}
   remember(file,name,e.message,now());used.push({message:e.message,back:backAt(e.message,now())});
  }
 }
 // Both are used up: name the one that returns first, so the job can go on then.
 throw Error(used.sort((a,b)=>(a.back??Infinity)-(b.back??Infinity)||0)[0].message);
}
