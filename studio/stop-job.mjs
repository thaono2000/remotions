import {spawnSync} from 'node:child_process';

// A Factory job starts workers, and they start AI programs, voices and renders.
// All of them must end, or they would go on using the allowance and the memory.
function programs(){
 const r=spawnSync('ps',['-axo','pid=,ppid=,lstart=,command='],{encoding:'utf8',maxBuffer:32*1024*1024,env:{...process.env,LC_ALL:'C'}});
 return (r.stdout??'').split('\n').flatMap(line=>{const m=/^\s*(\d+)\s+(\d+)\s+(\S+\s+\S+\s+\d+\s+[\d:]+\s+\d+)\s+(.*)$/.exec(line);return m?[{pid:Number(m[1]),parent:Number(m[2]),born:m[3],command:m[4]}]:[]});
}
const key=p=>p.pid+' '+p.born;
const signal=(p,name)=>{try{process.kill(p.pid,name)}catch{/* Already gone. */}};
export async function stopTree(pid,isMine,{patience=3000}={}){
 let all=programs();const root=all.find(p=>p.pid===pid);
 if(!root)return false;
 if(!isMine(root.command))throw Error('Tiến trình này không phải của tập đang chọn');
 // The start time tells a program from a later one with the same number.
 const known=new Map([[key(root),root]]),grow=()=>{for(let n=-1;n!==known.size;){n=known.size;const pids=new Set(all.filter(p=>known.has(key(p))).map(p=>p.pid));for(const p of all)if(pids.has(p.parent))known.set(key(p),p)}};
 grow();
 const deadline=Date.now()+patience;
 for(const p of known.values())signal(p,'SIGTERM');
 for(;;){
  await new Promise(r=>setTimeout(r,150));
  all=programs();grow();const left=all.filter(p=>known.has(key(p))&&!/^\(.*\)$|<defunct>/.test(p.command));
  if(!left.length)return true;
  if(Date.now()>deadline+3000)throw Error('Chưa dừng hẳn được. Thử lại sau vài giây.');
  for(const p of left)signal(p,Date.now()>deadline?'SIGKILL':'SIGTERM');
 }
}
