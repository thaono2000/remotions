import {spawnSync} from 'node:child_process';
import {insist} from './core.mjs';
import {tokens} from './factory-core.mjs';
export function wordErrorRate(expected,observed){
 const a=tokens(expected),b=tokens(observed);let row=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));row=next}
 return a.length?row[b.length]/a.length:1;
}
export function inspectSpeech(script,words){
 return script.groups.map(g=>{const w=words[g.id];insist(Array.isArray(w)&&w.length,'Missing transcript '+g.id);
 const wer=wordErrorRate(g.en,w.map(x=>x.word).join(' '));return {id:g.id,wordErrorRate:wer,warning:wer>.12?'ASR mismatch; listen to names/numbers and delivery':null}});
}
export function summarizePixelMotion(samples,{fps=3,windowSeconds=6,threshold=1.5,minFraction=.2,minWindowFraction=.08}={}){
 const values=samples.slice(1),windowFrames=fps*windowSeconds,active=v=>v>=threshold,windows=[];
 for(let start=0;start<values.length;start+=windowFrames){const part=values.slice(start,start+windowFrames);if(part.length<fps*3)continue;windows.push({fromSeconds:start/fps,durationSeconds:part.length/fps,activeFraction:part.filter(active).length/part.length})}
 const activeFraction=values.filter(active).length/Math.max(1,values.length);
 return {sampleCount:values.length,fps,threshold,activeFraction,windowSeconds,minWindowActivity:Math.min(...windows.map(w=>w.activeFraction)),lowActivityWindows:windows.filter(w=>w.activeFraction<minWindowFraction).length,blocking:activeFraction<minFraction};
}
function inspectPixelMotion(file){
 const r=spawnSync('ffmpeg',['-hide_banner','-v','info','-i',file,'-vf','fps=3,scale=96:54:flags=area,format=gray,tblend=all_mode=difference,signalstats,metadata=print','-an','-f','null','-'],{encoding:'utf8',maxBuffer:32*1024*1024,timeout:600000});
 insist(r.status===0&&!r.error,'Pixel motion QA decode failed: '+(r.error?.message||r.stderr?.slice(-500)));
 const samples=[...(r.stderr??'').matchAll(/lavfi\.signalstats\.YAVG=([\d.]+)/g)].map(m=>Number(m[1]));insist(samples.length>=10,'Insufficient decoded frames for pixel motion QA');
 return summarizePixelMotion(samples);
}
export function inspectRenderedVideo(file){
 const r=spawnSync('ffmpeg',['-hide_banner','-nostats','-i',file,'-vf','freezedetect=n=-50dB:d=6,blackdetect=d=0.7:pix_th=0.08','-af','silencedetect=n=-45dB:d=1.2,volumedetect','-f','null','-'],{encoding:'utf8',maxBuffer:32*1024*1024,timeout:600000});
 insist(r.status===0&&!r.error,'Video QA decode failed: '+(r.error?.message||r.stderr?.slice(-500)));
 const log=r.stderr??'',freezes=[...log.matchAll(/freeze_start:\s*([\d.]+)/g)].map(m=>Number(m[1])),black=[...log.matchAll(/black_start:([\d.]+).*?black_duration:([\d.]+)/g)].map(m=>({start:Number(m[1]),duration:Number(m[2])})),silences=[...log.matchAll(/silence_end:\s*([\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)/g)].map(m=>({end:Number(m[1]),duration:Number(m[2])})),peak=log.match(/max_volume:\s*([-\d.]+)\s*dB/);
 const motion=inspectPixelMotion(file);
 return {decoded:true,freezes,black,silences,motion,peakDbfs:peak?Number(peak[1]):null,blocking:motion.blocking||freezes.length>0||black.some(x=>x.duration>=1)||silences.some(x=>x.duration>=3),limit:'Decoded pixel activity can catch slideshow-like output; a passing score still requires human review for meaningful animation, pronunciation and truth.'};
}

export function inspectWav(file){
 const r=spawnSync('ffmpeg',['-hide_banner','-nostats','-i',file,'-af','silencedetect=n=-45dB:d=3','-f','null','-'],{encoding:'utf8',maxBuffer:4*1024*1024,timeout:120000});
 insist(r.status===0&&!r.error,'WAV QA decode failed');
 const gaps=[...(r.stderr??'').matchAll(/silence_end:\s*([\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)/g)].map(m=>({end:Number(m[1]),duration:Number(m[2])}));
 return {gaps,blocking:gaps.some(g=>g.duration>=3)};
}
export function affectedScenes(plan,report){
 const ranges=[...report.freezes.map(start=>[start,start+6.1]),...report.black.map(b=>[b.start,b.start+b.duration])];
 return plan.scenes.filter(s=>ranges.some(([start,end])=>s.from/30<end&&(s.from+s.duration)/30>start)).map(s=>s.id);
}
export function replaceAffectedScenes(scenes,replacement,ids){
 const allowed=new Set(ids);insist(Array.isArray(replacement)&&replacement.length===allowed.size&&new Set(replacement.map(s=>s.id)).size===allowed.size&&replacement.every(s=>allowed.has(s.id)),'QA repair attempted changes outside failed scenes');
 return scenes.map(s=>{const next=replacement.find(x=>x.id===s.id);if(!next)return s;insist(JSON.stringify(next.groups.map(g=>g.id))===JSON.stringify(s.groups.map(g=>g.id)),'QA repair changed narration groups');return next});
}
