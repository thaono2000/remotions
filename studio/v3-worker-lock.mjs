import fs from 'node:fs';
import path from 'node:path';
import {insist} from './core.mjs';
// One job may write a script while another one draws, speaks and renders.
const files={making:'studio/factory-worker.lock',writing:'studio/factory-writer.lock'};
const filename=(root,lane)=>{insist(files[lane],'Unknown lane');return path.join(root,files[lane])};
export const runningWorkers=root=>Object.keys(files).map(lane=>({...workerStatus(root,lane),lane})).filter(w=>w.running);
export function workerStatus(root,lane='making'){
 const p=filename(root,lane);if(!fs.existsSync(p))return {running:false};
 let record;try{record=JSON.parse(fs.readFileSync(p,'utf8'))}catch{return {running:true,error:'Worker lock unreadable; inspect local worker before removal'}}
 if(!Number.isInteger(record.pid)||record.pid<=0)return {running:true,error:'Invalid worker lock'};
 try{process.kill(record.pid,0);return {running:true,...record}}catch(e){if(e.code==='ESRCH')return {running:false,stale:true,...record};return {running:true,...record,error:e.message}}
}
export function acquireWorker(root,id,command,lane='making'){
 const p=filename(root,lane),before=workerStatus(root,lane);insist(!before.running,'Another Factory worker is running');
 if(before.stale){const current=workerStatus(root,lane);insist(current.stale&&current.pid===before.pid,'Worker lock changed');fs.unlinkSync(p)}
 const record={pid:process.pid,id,command,startedAt:new Date().toISOString()};
 fs.writeFileSync(p,JSON.stringify(record),{flag:'wx'});
 return ()=>{try{const current=JSON.parse(fs.readFileSync(p,'utf8'));if(current.pid===record.pid&&current.startedAt===record.startedAt)fs.unlinkSync(p)}catch{}};
}
