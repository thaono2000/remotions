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
export function inspectRenderedVideo(file){
 const r=spawnSync('ffmpeg',['-hide_banner','-nostats','-i',file,'-vf','freezedetect=n=-50dB:d=6,blackdetect=d=0.7:pix_th=0.08','-af','silencedetect=n=-45dB:d=1.2,volumedetect','-f','null','-'],{encoding:'utf8',maxBuffer:32*1024*1024,timeout:600000});
 insist(r.status===0&&!r.error,'Video QA decode failed: '+(r.error?.message||r.stderr?.slice(-500)));
 const log=r.stderr??'',freezes=[...log.matchAll(/freeze_start:\s*([\d.]+)/g)].map(m=>Number(m[1])),black=[...log.matchAll(/black_start:([\d.]+).*?black_duration:([\d.]+)/g)].map(m=>({start:Number(m[1]),duration:Number(m[2])})),silences=[...log.matchAll(/silence_end:\s*([\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)/g)].map(m=>({end:Number(m[1]),duration:Number(m[2])})),peak=log.match(/max_volume:\s*([-\d.]+)\s*dB/);
 return {decoded:true,freezes,black,silences,peakDbfs:peak?Number(peak[1]):null,blocking:freezes.length>0||black.some(x=>x.duration>=1)||silences.some(x=>x.duration>=3),limit:'Pixel freeze, black and silence detection only; cannot establish creative quality, pronunciation or truth.'};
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
