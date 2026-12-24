import os from 'node:os';
import {spawnSync} from 'node:child_process';

// Speed settings only. Nothing here can change a frame, a word or a source, so
// this file is left out of the review fingerprint and the scene cache key.
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const choice=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi?v:null;
export function availableMemory(){
 if(process.platform==='darwin'){
  // os.freemem() leaves out memory that macOS can reclaim at once.
  const r=spawnSync('memory_pressure',['-Q'],{encoding:'utf8',timeout:5000}),m=/free percentage:\s*(\d+)%/.exec(r.stdout??'');
  if(m)return os.totalmem()*Number(m[1])/100;
 }
 return os.freemem();
}
// Half the cores and about 1 GB for each browser tab, from two to five.
export function renderThreads(c={},{cores=os.cpus().length,memory=availableMemory()}={}){
 return choice(c.renderConcurrency,1,8)??clamp(Math.min(Math.floor(cores/2),Math.floor(memory/2**30)),2,5);
}
export const researchThreads=(c={})=>choice(c.researchConcurrency,1,3)??3;
// Chapters of a long episode that are written at the same time.
export const writingThreads=(c={})=>choice(c.writingConcurrency,1,4)??4;
// GPT draws elsewhere, so the voice model has the memory to itself.
export const drawWhileSpeaking=(c={})=>typeof c.parallelLocalStages==='boolean'?c.parallelLocalStages:c.imageProvider==='gpt';
