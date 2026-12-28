// Two jobs may run side by side: one writes a script, which mostly waits for AI
// answers, and one draws, speaks and renders, which needs this computer's memory.
// Each lane has its own line. The line lives as long as the dashboard: a job
// that never started has changed nothing, so its episode simply waits again.
export const lanes=['making','writing'];
export function jobQueue({launch,occupied,problem,now=Date.now}){
 const active={making:null,writing:null},line=[];
 // A job may name the time before which it cannot go on; others pass it.
 const due=j=>!(j.after>now());
 const free=lane=>!active[lane]&&!occupied(lane);
 const start=job=>{active[job.lane]=job;job.waiting=null;try{launch(job)}catch(e){active[job.lane]=null;throw e}};
 const busy=episode=>!!episode&&[...Object.values(active),...line].some(j=>j?.episode===episode);
 return {
  active:lane=>active[lane],
  running:()=>lanes.some(lane=>active[lane]),
  waiting:()=>[...line],
  busy,
  // Starts at once in an empty lane. Then a lack of memory is said right away.
  add(job,{wait=true}={}){
   if(busy(job.episode))throw Error('Tập này đang chạy hoặc đang chờ tới lượt.');
   if(free(job.lane)&&due(job)&&!line.some(j=>j.lane===job.lane&&due(j))){const why=problem(job);if(why)throw Error(why);start(job);return job}
   if(!wait)throw Error('Another local job is running');
   line.push(job);return job;
  },
  remove(id){const i=line.findIndex(j=>j.id===id);if(i<0)throw Error('Việc này không còn trong hàng chờ. Có thể nó đã bắt đầu chạy.');return line.splice(i,1)[0]},
  ended(job){if(active[job.lane]===job)active[job.lane]=null},
  // Another account has its own allowance, so nobody waits for the old one.
  hurry(){for(const j of line)delete j.after;this.next()},
  // Called when a job ends and once a minute, since memory can become free later.
  next(){
   for(const lane of lanes){
    const job=line.find(j=>j.lane===lane&&due(j));if(!job||!free(lane))continue;
    try{job.waiting=problem(job)}catch(e){job.waiting=e.message}
    if(job.waiting)continue;
    line.splice(line.indexOf(job),1);
    try{start(job)}catch(e){job.status='failed';job.log=e.message;job.finished=new Date().toISOString()}
   }
  }
 };
}
