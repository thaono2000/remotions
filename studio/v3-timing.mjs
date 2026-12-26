import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {atomic} from './v3-cache.mjs';
import {safeId} from './core.mjs';

// Wall-clock record of each run. It is a report for people: no check reads it,
// it is not part of the review, and a failure to write it never stops a job.
const fileOf=folder=>path.join(folder,'timings.json'),ended=['SCRIPT_READY','REVIEW_READY','COMPLETED','BLOCKED'];
export function readTimings(folder){
 try{const x=JSON.parse(fs.readFileSync(fileOf(folder),'utf8'));return Array.isArray(x.runs)?x.runs:[]}catch{return []}
}
function update(folder,change){
 try{const runs=readTimings(folder);change(runs);atomic(fileOf(folder),{runs:runs.slice(-20)})}catch(e){console.warn('Timing not saved: '+e.message)}
}
export function beginRun(folder,command,now=Date.now()){
 update(folder,runs=>runs.push({command,startedAt:now,endedAt:null,result:null,stages:[],tasks:[]}));
}
export function markStage(folder,name,now=Date.now()){
 update(folder,runs=>{
  const run=runs.at(-1);if(!run||run.endedAt)return;
  if(ended.includes(name)){run.endedAt=now;run.result=name}
  else if(run.stages.at(-1)?.name!==name)run.stages.push({name,at:now});
 });
}
// A task may overlap others inside one stage, such as artwork and voice.
export async function timed(folder,name,task){
 const start=Date.now();
 try{return await task()}
 finally{const seconds=(Date.now()-start)/1000;update(folder,runs=>runs.at(-1)?.tasks.push({name,seconds}))}
}
export function summarize(run){
 const end=run.endedAt??run.stages.at(-1)?.at??run.startedAt,total=(end-run.startedAt)/1000,sum=new Map();
 run.stages.forEach((s,i)=>sum.set(s.name,(sum.get(s.name)??0)+((run.stages[i+1]?.at??end)-s.at)/1000));
 return {command:run.command,startedAt:new Date(run.startedAt).toISOString(),result:run.result,seconds:Math.round(total),
  stages:[...sum].map(([name,seconds])=>({name,seconds:Math.round(seconds),share:total?Math.round(100*seconds/total):0})),
  tasks:run.tasks.map(t=>({name:t.name,seconds:Math.round(t.seconds)}))};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const id=process.argv[2];safeId(id);
 const runs=readTimings(path.join(path.dirname(fileURLToPath(import.meta.url)),'projects',id,'factory'));
 for(const r of runs.map(summarize)){
  console.log('\n'+r.startedAt+' '+r.command+' → '+(r.result??'unfinished')+', '+r.seconds+'s');
  for(const s of r.stages)console.log('  '+s.name.padEnd(18)+String(s.seconds).padStart(5)+'s '+String(s.share).padStart(3)+'%');
  for(const t of r.tasks)console.log('    '+t.name.padEnd(28)+String(t.seconds).padStart(5)+'s');
 }
 if(!runs.length)console.log('No timed run yet for '+id);
}
