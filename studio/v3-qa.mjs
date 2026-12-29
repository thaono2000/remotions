import {spawnSync} from 'node:child_process';
import {insist} from './core.mjs';
import {tokens} from './factory-core.mjs';
import {sceneKey} from './v3-cache.mjs';
export function wordErrorRate(expected,observed){
 const a=tokens(expected),b=tokens(observed);let row=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));row=next}
 return a.length?row[b.length]/a.length:1;
}
export function inspectSpeech(script,words){
 return script.groups.map(g=>{const w=words[g.id];insist(Array.isArray(w)&&w.length,'Missing transcript '+g.id);
 const wer=wordErrorRate(g.en,w.map(x=>x.word).join(' '));return {id:g.id,wordErrorRate:wer,warning:wer>.12?'ASR mismatch; listen to names/numbers and delivery':null}});
}
// samples[0] is a reference. Each subsequent difference represents a
// 1/fps interval. Keep even a short final window for repair targeting.
export function summarizePixelMotion(samples,{fps=3,windowSeconds=6,threshold=1.5,minFraction=.2,minWindowFraction=.08,scenes=[]}={}){
 const values=samples.slice(1),windowFrames=fps*windowSeconds;
 insist(Number.isInteger(windowFrames)&&windowFrames>0&&fps>0,'Invalid motion sampling window');
 const counts=[0];
 for(const v of values)counts.push(counts.at(-1)+Number(v>=threshold));
 const fraction=(start,end)=>(counts[end]-counts[start])/(end-start);
 const activeFraction=values.length?fraction(0,values.length):0;
 const blocking=activeFraction<minFraction;
 const windows=[];
 for(let start=0;start<values.length;start+=windowFrames){
  const end=Math.min(start+windowFrames,values.length);
  windows.push({fromSeconds:start/fps,durationSeconds:(end-start)/fps,activeFraction:fraction(start,end)});
 }
 const sustained=windows.filter(w=>w.durationSeconds>=3);
 // Use the same threshold that blocked the episode for selecting scenes.
 // The more severe 8% diagnostic alone can miss a uniformly slow episode.
 const repairWindows=[];
 if(blocking){
  if(scenes.length){
   // Assign each sampled interval to exactly one scene by its midpoint.
   const boundary=frame=>Math.max(0,Math.min(values.length,Math.ceil(frame*fps/30-.5)));
   for(const scene of scenes){
    const start=boundary(scene.from),end=boundary(scene.from+scene.duration);
    if(end<=start)continue;
    const score=fraction(start,end);
    if(score<minFraction)repairWindows.push({scene:scene.id,fromSeconds:scene.from/30,durationSeconds:scene.duration/30,activeFraction:score});
   }
  }
  if(!repairWindows.length)repairWindows.push(...windows.filter(w=>w.activeFraction<minFraction));
 }
 return {sampleCount:values.length,fps,threshold,activeFraction,minFraction,windowSeconds,
  minWindowActivity:sustained.length?Math.min(...sustained.map(w=>w.activeFraction)):null,
  lowActivityWindows:sustained.filter(w=>w.activeFraction<minWindowFraction).length,repairWindows,blocking};
}
// Predict the decoded activity score from a compiled plan, before any render.
// Calibrated on 564 decoded samples of three real previews (2026-12-23): no
// sample without a planned change was active. A lone pose swap averages about
// 1.2 against the 1.5 threshold, so it rarely counts. This is a planning aid;
// inspectRenderedVideo still decides on the real pixels.
const activityWeight={reframe:1,'data-bars':.85,'timeline-steps':.85,insert:1,'prop-transfer':.65,walk:.65,interaction:.65,card:.5,enter:.5,exit:.5,'map-reveal':.5,'prop-reveal':.5,headline:.3,pose:.1,'prop-look':.5,'prop-move':.65,'prop-hide':.5,tag:.4,title:.3,light:.5};
export function estimateActivity(plan,fps=3){
 const events=[],step=30/fps;let end=0,first=true;
 for(const scene of plan.scenes){
  end=Math.max(end,scene.from+scene.duration);
  for(const beat of scene.beats){
   const from=scene.from+beat.from;
   if(!first)events.push({from,to:from,weight:1});first=false;
   for(const a of beat.motion.actions){
    const kind=a.kind==='prop-reveal'&&beat.props?.[a.prop]?.insert?'insert':a.kind;
    events.push({from:from+a.at,to:from+a.at+a.frames,weight:activityWeight[kind]??0});
   }
  }
 }
 // The fps filter keeps the source frame nearest to each output timestamp.
 const offset=Math.ceil(step/2)-1,count=Math.max(1,Math.floor(end/step)-1),scores=[];
 for(let i=0;i<count;i++){
  const lo=i*step+offset,hi=lo+step;
  const hits=events.filter(e=>e.from===e.to?e.from>lo&&e.from<=hi:Math.min(e.to,hi)-Math.max(e.from,lo)>=step*.3);
  scores.push({frame:(lo+hi)/2,value:hits.length>1?1:hits[0]?.weight??0});
 }
 const mean=list=>list.length?list.reduce((n,x)=>n+x.value,0)/list.length:0;
 return {activeFraction:mean(scores),scenes:plan.scenes.map(s=>({scene:s.id,activeFraction:mean(scores.filter(x=>x.frame>=s.from&&x.frame<s.from+s.duration))}))};
}
export function requireActivity(plan,minFraction=.22){
 const {activeFraction,scenes}=estimateActivity(plan);
 const low=scenes.filter(s=>s.activeFraction<minFraction).map(s=>s.scene);
 if(!(activeFraction>=minFraction))throw Object.assign(Error(lowActivity(activeFraction,scenes,minFraction)),{scenes:low});
 return activeFraction;
}
export function lowActivity(activeFraction,scenes,minFraction=.22){
 const pct=x=>(100*x).toFixed(0)+'%';
 return 'Predicted picture activity '+pct(activeFraction)+' is below '+pct(minFraction)+' ('+scenes.map(s=>s.scene+' '+pct(s.activeFraction)).join(', ')+'). '+activityNote;
}
export const activityNote='The finished video is decoded and at least 20% of its third-of-a-second steps must visibly change. A pose change alone is too small to count. What counts: a cut to another background or composition, a 1 to 1.5 second push-in or pan toward the thing being named, a prop travelling, an insert or data panel appearing. Tie each one to the spoken idea.';
export function inspectRenderedVideo(file,plan){
 // Detect frozen/black frames at full rate before sampling the same decode.
 const videoFilters=[
  'freezedetect=n=-50dB:d=6','blackdetect=d=0.7:pix_th=0.08',
  'fps=3','scale=96:54:flags=area','format=gray','tblend=all_mode=difference',
  'signalstats','metadata=mode=print:key=lavfi.signalstats.YAVG'
 ].join(',');
 const r=spawnSync('ffmpeg',['-hide_banner','-nostats','-v','info','-xerror','-i',file,'-vf',videoFilters,
  '-af','silencedetect=n=-45dB:d=1.2,volumedetect','-f','null','-'],
  {encoding:'utf8',maxBuffer:32*1024*1024,timeout:600000});
 insist(r.status===0&&!r.error,'Video QA decode failed: '+(r.error?.message||r.stderr?.slice(-500)));
 const log=r.stderr??'',freezes=[...log.matchAll(/freeze_start:\s*([\d.]+)/g)].map(m=>Number(m[1])),black=[...log.matchAll(/black_start:([\d.]+).*?black_duration:([\d.]+)/g)].map(m=>({start:Number(m[1]),duration:Number(m[2])})),silences=[...log.matchAll(/silence_end:\s*([\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)/g)].map(m=>({end:Number(m[1]),duration:Number(m[2])})),peak=log.match(/max_volume:\s*([-\d.]+)\s*dB/);
 const differences=[...log.matchAll(/lavfi\.signalstats\.YAVG=([\d.]+)/g)].map(m=>Number(m[1]));
 insist(differences.length>=10,'Insufficient decoded frames for pixel motion QA');
 // tblend already removes the first reference frame.
 const motion=summarizePixelMotion([0,...differences],{scenes:plan?.scenes});
 return {decoded:true,freezes,black,silences,motion,peakDbfs:peak?Number(peak[1]):null,blocking:motion.blocking||freezes.length>0||black.some(x=>x.duration>=1)||silences.some(x=>x.duration>=3),limit:'Decoded pixel activity can catch slideshow-like output; a passing score still requires human review for meaningful animation, pronunciation and truth.'};
}

export function inspectWav(file){
 const r=spawnSync('ffmpeg',['-hide_banner','-nostats','-i',file,'-af','silencedetect=n=-45dB:d=3','-f','null','-'],{encoding:'utf8',maxBuffer:4*1024*1024,timeout:120000});
 insist(r.status===0&&!r.error,'WAV QA decode failed');
 const gaps=[...(r.stderr??'').matchAll(/silence_end:\s*([\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)/g)].map(m=>({end:Number(m[1]),duration:Number(m[2])}));
 return {gaps,blocking:gaps.some(g=>g.duration>=3)};
}
export function affectedScenes(plan,report){
 const ranges=[...report.freezes.map(start=>[start,start+6.1]),
  ...report.black.filter(b=>b.duration>=1).map(b=>[b.start,b.start+b.duration])];
 const slow=new Set();
 if(report.motion?.blocking){
  for(const w of report.motion.repairWindows??[]){
   if(w.scene)slow.add(w.scene);
   else ranges.push([w.fromSeconds,w.fromSeconds+w.durationSeconds]);
  }
 }
 return plan.scenes.filter(s=>slow.has(s.id)||ranges.some(([start,end])=>
  s.from/30<end&&(s.from+s.duration)/30>start)).map(s=>s.id);
}
export function qaFailure(plan,report){
 const causes=[];
 if(report.motion?.blocking)causes.push('low pixel activity '+(100*report.motion.activeFraction).toFixed(1)+'%');
 if(report.freezes.length)causes.push('frozen frames');
 if(report.black.some(b=>b.duration>=1))causes.push('black frames');
 if(report.silences.some(s=>s.duration>=3))causes.push('long silence');
 const ids=affectedScenes(plan,report);
 return causes.join(', ')+(ids.length?' in '+ids.join(', '):'');
}
export function previewRepairTargets(plan,report,pass){
 if(pass!==0||!report.blocking||report.silences.some(s=>s.duration>=3))return [];
 return affectedScenes(plan,report);
}
export function verifyVisualRepair(before,after,ids){
 // Both plans use the same renderer. Ignore planning notes and audio bytes.
 const failed=new Set(ids),changed=[];
 insist(before.scenes.length===after.scenes.length,'Repair changed scene count');
 for(const [i,scene] of before.scenes.entries()){
  const next=after.scenes[i];
  insist(scene.id===next.id&&scene.from===next.from&&scene.duration===next.duration,'Repair changed scene timing or order');
  insist(JSON.stringify(scene.audio)===JSON.stringify(next.audio),'Repair changed narration in '+scene.id);
  if(sceneKey(scene,before,[])!==sceneKey(next,after,[])){
   insist(failed.has(scene.id),'Repair changed healthy scene '+scene.id);
   changed.push(scene.id);
  }
 }
 insist(changed.length,'Repair changed no visuals. Reusing the same preview would fail again for '+ids.join(', '));
 return changed;
}
export function replaceAffectedScenes(scenes,replacement,ids){
 const allowed=new Set(ids);insist(Array.isArray(replacement)&&replacement.length===allowed.size&&new Set(replacement.map(s=>s.id)).size===allowed.size&&replacement.every(s=>allowed.has(s.id)),'QA repair attempted changes outside failed scenes');
 return scenes.map(s=>{const next=replacement.find(x=>x.id===s.id);if(!next)return s;insist(JSON.stringify(next.groups.map(g=>g.id))===JSON.stringify(s.groups.map(g=>g.id)),'QA repair changed narration groups');return next});
}
