import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// One line for every AI answer: which step asked, the tokens, and how full the
// allowance was afterwards. Only numbers are kept, never a prompt or an answer.
export const ledgerOf=p=>{const m=/^(.*\/projects\/AUTO-[\w-]+)(?:\/|$)/.exec(p);return m?m[1]+'/factory/ai-usage.jsonl':null};
export function stepOf(p){
 const rest=p.split(/\/projects\/AUTO-[\w-]+\//)[1]??'';
 if(/^factory\/research-v3\//.test(rest))return 'research';
 if(/^factory\/(acting|look)\/|director-trace|repair-trace-\d/.test(rest)&&!/story-repair/.test(rest))return 'director';
 return /^factory\//.test(rest)?'script':'artwork';
}
// Codex writes a log for each thread. Its last count holds the tokens of the
// thread and the share of the allowance that is used up.
export function threadUsage(home,thread,now=Date.now()){
 if(!/^[0-9a-f-]{20,60}$/i.test(thread??''))return null;
 for(const back of [0,1]){
  const d=new Date(now-back*86400000),dir=path.join(home,'sessions',String(d.getFullYear()),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0'));
  const name=fs.existsSync(dir)&&fs.readdirSync(dir).find(n=>n.endsWith(thread+'.jsonl'));if(!name)continue;
  let total=null,limits=null,model=null,effort=null;
  for(const line of fs.readFileSync(path.join(dir,name),'utf8').split('\n')){
   if(!/"(token_count|turn_context)"/.test(line.slice(0,300)))continue;
   let p;try{p=JSON.parse(line).payload}catch{continue}
   if(p?.type==='token_count'){total=p.info?.total_token_usage??total;limits=p.rate_limits??limits}
   else if(p?.model){model=p.model;effort=p.effort??effort}
  }
  return total&&{model,effort,input:total.input_tokens??0,cached:total.cached_input_tokens??0,output:total.output_tokens??0,
   five:limits?.primary?.used_percent??null,week:limits?.secondary?.used_percent??null,resets:limits?.primary?.resets_at??null};
 }
 return null;
}
// Keeping count must never stop a job.
export function noteUsage(place,{provider,home=null,thread=null,effort=null,usage=null}){
 try{
  const file=ledgerOf(place);if(!file||!fs.existsSync(path.dirname(file)))return;
  const real=home||path.join(os.homedir(),'.codex'),u=usage??threadUsage(real,thread);if(!u)return;
  const entry={at:new Date().toISOString(),step:stepOf(place),scene:/SC\d+/.exec(path.basename(place))?.[0]??null,provider,account:provider==='codex'?(home?path.basename(home):'main'):null,...u,effort:effort??u.effort??null};
  fs.appendFileSync(file,JSON.stringify(entry)+'\n');
 }catch(e){console.warn('Usage not saved: '+e.message)}
}
export function readLedger(file){
 let text;try{text=fs.readFileSync(file,'utf8')}catch{return []}
 return text.split('\n').flatMap(line=>{try{const x=JSON.parse(line);return x&&x.step?[x]:[]}catch{return []}});
}
