import fs from 'node:fs';
import {spawnSync} from 'node:child_process';

// Checked before the dashboard starts a heavy local job. Decides only whether a
// job may start, so this file is left out of the review fingerprint.
const SWAP_MAX_GB=20,DISK_MIN_GB=10;
const out=(cmd,args)=>{const r=spawnSync(cmd,args,{encoding:'utf8',timeout:3000,maxBuffer:16*2**20});return r.status===0?r.stdout:''};
const RUNNING=[
 ['ComfyUI',/python\S* (\S*\/)?main\.py .*--listen/],
 ['V3 Factory',/node\S* (\S*\/)?factory\.mjs (resume|revise|approve-script)\b/],
 ['thu giọng Ryan',/\/voice\.py\b|studio\/\.venv\/bin\/python/],
 ['Whisper',/factory-align\.py/],
 ['render video',/remotion\S* render\b|\/v3-paint\.mjs/]
];
// Free memory (%) a job needs to start, or null when it is light.
export function memoryNeed([script='',cmd='']=[],config={}){
 const name=script.split('/').at(-1);
 // A script needs no memory, and producing copies the finished video.
 if(name==='factory.mjs')return cmd.startsWith('write-')||['start','produce'].includes(cmd)?null:config.imageProvider==='gpt'?45:50;
 if(name==='smoke.mjs')return 20;
 if(name==='cli.mjs')return cmd==='voice'?50:['stills','beats','scene','preview','final'].includes(cmd)?20:null;
 return null;
}
// The shell around a job is not the job itself.
export function heavyJobs(list=out('ps',['-axo','command='])){
 const names=list.split('\n').filter(l=>!/^\S*\b(zsh|bash|sh) /.test(l)).flatMap(l=>RUNNING.find(([,p])=>p.test(l))?.[0]??[]);
 return [...new Set(names)];
}
export function memoryState(){
 if(process.platform!=='darwin')return null;
 const [free,pressure,swap='']=out('sysctl',['-n','kern.memorystatus_level','kern.memorystatus_vm_pressure_level','vm.swapusage']).split('\n');
 const used=/used = ([\d.]+)M/.exec(swap),disk=fs.statfsSync(import.meta.dirname);
 if(!/^\d+$/.test(free)||!/^\d+$/.test(pressure??'')||!used)return null;
 return {free:Number(free),pressure:Number(pressure),swap:Number(used[1])/1024,disk:disk.bavail*disk.bsize/2**30};
}
// Why a job must wait, in the words shown on the dashboard. Null means go ahead,
// also when this computer does not report its memory.
export function memoryProblem(need,state,jobs=[]){
 if(need===null)return null;
 if(jobs.length)return 'Máy đang chạy việc nặng khác: '+jobs.join(', ')+'. Đợi việc đó xong rồi bấm lại, để máy không bị tràn bộ nhớ.';
 if(!state)return null;
 const why=[];
 if(state.pressure>=2)why.push('macOS đang báo thiếu bộ nhớ');
 if(state.free<need)why.push('RAM trống '+state.free+'%, cần ít nhất '+need+'%');
 // Old swap is harmless once memory is free again.
 if(state.swap>SWAP_MAX_GB&&state.free<50)why.push('swap đã dùng '+Math.round(state.swap)+' GB');
 if(state.disk<DISK_MIN_GB)why.push('ổ đĩa chỉ còn '+Math.floor(state.disk)+' GB, cần ít nhất '+DISK_MIN_GB+' GB');
 return why.length?'Chưa đủ bộ nhớ để chạy: '+why.join('; ')+'. Tắt bớt ứng dụng nặng (Docker, Chrome…) hoặc dọn ổ đĩa rồi bấm lại.':null;
}
export function requireMemory(args,config){
 const need=memoryNeed(args,config);if(need===null)return;
 const problem=memoryProblem(need,memoryState(),heavyJobs());if(problem)throw Error(problem);
}
