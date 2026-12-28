import fs from 'node:fs';
import {insist} from './core.mjs';

// The presenter moves the mouth while the narrator speaks. It follows how loud the
// voice is, not the sounds: closed, half open or open. Everybody else is silent,
// because it is always the presenter who tells the story.
//
// Where the mouth of each picture is, in its own pixels: `cover` is the part of the
// flat face to paint over before another mouth is drawn, a box or the corners of a
// shape that keeps clear of the jaw, `x` and `y` the middle of
// the upper lip, `w` the width and `own` the level the picture itself shows. A
// changed file has another hash and keeps its mouth still until it is measured.
const mouths={
 idle:{sha256:'9daecf1036be1dc719e564c56d6e7a45aecfa1603b028353e8a052b727d48e5e',cover:[476,325,664,388],skin:'#fcf3f0',x:572,y:336,w:132,own:0},
 talk:{sha256:'12e616f4903cef5bfe68605636c0121d1c43a8a77e4b014a0703d4db326df363',cover:[484,316,662,322,654,376,612,432,552,436,502,402],skin:'#fcf3ef',x:574,y:334,w:140,own:2},
 explain:{sha256:'1be52a0c41dfc21ff802535131433ee47d1f811ab39c0dde9ff05e9cdccdb441',cover:[494,324,632,408],skin:'#faf1ef',x:562,y:336,w:124,own:1},
 point:{sha256:'77679355299fbf76ed27a27db2d96cba6db1c661a1aed65caf43e3e8b0ce7c8c',cover:[444,325,614,388],skin:'#fbf0ec',x:528,y:336,w:132,own:0},
 skeptical:{sha256:'cee182317a8f420ca2ae731f4697ccf17da4d16a2c79e2ecc8710ad473727aca',cover:[518,326,622,390],skin:'#f9efec',x:570,y:342,w:110,own:0},
 surprised:{sha256:'341f3eba69e028400e0e8b754df36bc8aecb17e1b460349345448f10a05e8475',cover:[560,334,648,430],skin:'#fbefeb',x:604,y:340,w:112,own:0,round:true},
};
const known=new Map(Object.values(mouths).map(({sha256,...mouth})=>[sha256,mouth]));

// The samples of a recording, 24 kHz in one channel, which is what voice.py writes.
function samples(file){
 const w=fs.readFileSync(file);insist(w.toString('latin1',0,4)==='RIFF'&&w.toString('latin1',8,12)==='WAVE','Not a recording: '+file);
 let form=null;
 for(let at=12;at+8<=w.length;){
  const id=w.toString('latin1',at,at+4),size=w.readUInt32LE(at+4),from=at+8;
  if(id==='fmt ')form={channels:w.readUInt16LE(from+2),rate:w.readUInt32LE(from+4),bits:w.readUInt16LE(from+14)};
  if(id==='data'){
   insist(form?.channels===1&&form.rate===24000&&form.bits===16,'The voice must have 24 kHz, 16 bits and one channel: '+file);
   const n=Math.min(size,w.length-from)>>1,pcm=new Int16Array(n);for(let i=0;i<n;i++)pcm[i]=w.readInt16LE(from+2*i);return pcm;
  }
  at=from+size+(size&1);
 }
 throw Error('No sound in '+file);
}
// One level for each frame. A syllable stands out from the half second around it;
// a mouth stays at least three frames as it is, so it never flickers.
export function mouthLevels(pcm,frames){
 const k=800,loudness=Array.from({length:frames},(_,f)=>{
  let sum=0,n=0;for(let i=Math.max(0,Math.floor((f-.3)*k));i<Math.min(pcm.length,(f+1.3)*k);i++){sum+=pcm[i]**2;n++}
  return Math.sqrt(sum/(n||1));
 }),loud=[...loudness].sort((a,b)=>a-b)[Math.floor(frames*.9)]??0;
 let now=0,since=3;
 return loudness.map((v,f)=>{
  const near=loudness.slice(Math.max(0,f-5),f+6),mean=near.reduce((a,b)=>a+b)/near.length;
  const want=!loud||v<loud*.1?0:v>mean*1.12&&v>loud*.45?2:v<mean*.72?0:1;
  if(want!==now&&since>=3){now=want;since=1}else since++;
  return now;
 }).join('');
}
// Adds the mouth to a finished timeline, after all checks of its movement: a
// moving mouth alone does not make a still picture lively.
export function speaking(timeline,fileOf){
 for(const s of timeline.scenes){
  const levels=Array(s.duration).fill('0');
  if(!s.beats.some(b=>b.actors.some(a=>a.role==='host')))continue;
  for(const a of s.audio)[...mouthLevels(samples(fileOf(a.path)),a.duration)].forEach((v,f)=>{levels[a.from+f]=v});
  for(const b of s.beats){
   if(!b.actors.some(a=>a.role==='host'))continue;
   const withMouth=art=>{const mouth=known.get(art?.sha256);return mouth?{...art,mouth}:art};
   b.voice={role:'host',levels:levels.slice(b.from,b.from+b.duration).join('')};
   for(const a of b.actors)if(a.role==='host')a.art=withMouth(a.art);
   for(const a of b.motion.actions)if(a.role==='host'&&a.art&&!Array.isArray(a.art))a.art=withMouth(a.art);
  }
 }
 return timeline;
}
