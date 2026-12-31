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
 surprised:{sha256:'341f3eba69e028400e0e8b754df36bc8aecb17e1b460349345448f10a05e8475',cover:[560,334,648,430],skin:'#fbefeb',x:604,y:340,w:112,own:-1,round:true},
};
const known=new Map(Object.values(mouths).map(({sha256,...mouth})=>[sha256,mouth]));

// The samples of a recording, 24 kHz in one channel, which is what voice.py writes.
function samples(file){
 const w=fs.readFileSync(file);insist(w.toString('latin1',0,4)==='RIFF'&&w.toString('latin1',8,12)==='WAVE','Not a recording: '+file);
 let form=null;
 for(let at=12;at+8<=w.length;){
  const id=w.toString('latin1',at,at+4),size=w.readUInt32LE(at+4),from=at+8;
  if(id==='fmt ')form={codec:w.readUInt16LE(from),channels:w.readUInt16LE(from+2),rate:w.readUInt32LE(from+4),bits:w.readUInt16LE(from+14)};
  if(id==='data'){
   insist(form?.codec===1&&form.channels===1&&form.rate===24000&&form.bits===16,'The voice must have 24 kHz, 16 bits and one channel: '+file);
   insist(size>0&&size%2===0&&from+size<=w.length,'Invalid voice data: '+file);
   const n=size/2,pcm=new Int16Array(n);for(let i=0;i<n;i++)pcm[i]=w.readInt16LE(from+2*i);return pcm;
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
 }),sorted=[...loudness].sort((a,b)=>a-b),loud=sorted[Math.floor(frames*.9)]||sorted.at(-1)||0;
 let now=0,since=3;
 return loudness.map((v,f)=>{
  const near=loudness.slice(Math.max(0,f-5),f+6),mean=near.reduce((a,b)=>a+b)/near.length;
  const want=!loud||v<loud*.1?0:v>mean*1.12&&v>loud*.45?2:v<mean*.72?0:1;
  if(want!==now&&since>=3){now=want;since=1}else since++;
  return now;
 }).join('');
}
// Keep this state local to a cut. Only the ordered history of the presenter
// matters, never worker completion order or the name of an episode.
export function hostHistory(){
 return {recent:[],pairs:new Map(),pool:new Map()};
}
const neutral=new Set([mouths.idle.sha256,mouths.talk.sha256,mouths.explain.sha256]);
const forHost=a=>a.role==='host';
function remember(history,art){
 const {recent,pairs}=history,hash=art.sha256;
 if(recent.length)pairs.set(recent[0]+hash,(pairs.get(recent[0]+hash)??0)+1);
 recent.unshift(hash);
 recent.length=Math.min(recent.length,4);
}
function choose(options,{recent,pairs},preferred){
 const score=p=> (p.sha256===recent[0]?100:0)+(p.sha256===recent[1]?3:0)
  +Math.min(6,pairs.get(recent[0]+p.sha256)??0)+(p.sha256===preferred?0:1);
 return options.reduce((best,p)=>!best||score(p)<score(best)?p:best,null);
}

// Flat backgrounds can opt into a separate actor. Change gestures at the
// start of a spoken phrase after a pause, never on every syllable.
function autoGestures(actor,beat,levels,history){
 const choices=actor.autoPoses;
 delete actor.autoPoses;
 insist(choices.length&&choices.every(p=>neutral.has(p.sha256)&&p.identity===actor.art.identity&&
  p.styleFamily===actor.art.styleFamily),'Invalid presenter palette');
 const starts=[0];
 for(const gap of levels.matchAll(/0{3,}(?=[12])/g)){
  const at=gap.index+gap[0].length;
  // On continuous speech allow a shorter breath after a long hold.
  const minHold=gap[0].length>=7?54:150;
  if(at-starts.at(-1)>=minHold&&levels.length-at>=30)starts.push(at);
 }
 for(const [i,at] of starts.entries()){
  const phrase=levels.slice(at,starts[i+1]??levels.length);
  const preferred=phrase.split('2').length-1>phrase.length*.3?mouths.explain:mouths.talk;
  const art=/[12]/.test(phrase)?choose(choices,history,preferred.sha256):
   choices.find(p=>p.sha256===mouths.idle.sha256)??actor.art;
  if(i&&history.recent[0]===art.sha256)continue;
  if(i)beat.motion.actions.push({kind:'pose',role:'host',at,frames:0,art,reason:'Narration resumes after a pause'});
  else Object.assign(actor,{art,path:art.path,width:art.width,heightPx:art.height});
  remember(history,art);
 }
}

// A replacement must fit the already reviewed silhouette. Never move the
// feet or substitute a reaction, a turn, a hand-off or the opening signature.
function fits(p,old){
 const bounds=a=>[(a.left-a.anchorX)/a.visibleHeight,(a.right-a.anchorX)/a.visibleHeight,
  (a.top-a.anchorY)/a.visibleHeight,(a.bottom-a.anchorY)/a.visibleHeight];
 const [l,r,t,b]=bounds(p),[left,right,top,bottom]=bounds(old);
 return l>=left-.01&&r<=right+.01&&t>=top-.01&&b<=bottom+.01;
}
function arrange(actor,beat,history,registered){
 const actions=beat.motion.actions.filter(forHost);
 const slots=[actor,...actions.filter(a=>a.kind==='pose'||a.kind==='interaction'||a.kind==='walk')];
 const protectedBeat=beat.voice?.arranged||actor.poseLocked||beat.motion.template==='signature'||
  beat.props?.length||actions.some(a=>a.kind!=='pose'||a.flip!==undefined)||
  beat.motion.actions.some(a=>a.closeup||a.takes||a.puts);
 for(const [i,slot] of slots.entries()){
  const old=slot.endArt??slot.art;
  if(!old)continue;
  const hash=old.sha256;
  if(!protectedBeat&&!slot.poseLocked&&history.recent.slice(0,2).includes(hash)&&
     (neutral.has(hash)||hash===mouths.point.sha256)){
   const next=slots[i+1]?.art?.sha256;
   const options=[...history.pool.values()].filter(p=>p.identity===old.identity&&p.styleFamily===old.styleFamily&&
    p.sha256!==hash&&p.sha256!==history.recent[0]&&p.sha256!==next&&
    registered.get(p.path)===p.sha256&&fits(p,old));
   const art=choose(options,history,mouths.idle.sha256);
   if(art){
    slot.art=art;
    if(slot===actor)Object.assign(actor,{path:art.path,width:art.width,heightPx:art.height});
   }
  }
  remember(history,slot.endArt??slot.art);
 }
}

// Factory compilation and early renders both bind the actual group WAVs
// before sceneKey() and before silentSubset() removes the audio track.
export function speaking(timeline,fileOf,history=hostHistory()){
 const registered=new Map((timeline.assets??[]).map(a=>[a.path,a.sha256]));
 const warned=new Set();
 function withMouth(art){
  const mouth=known.get(art.sha256);
  if(mouth)return {...art,mouth};
  if(!warned.has(art.path)){
   console.warn('Unmeasured host pose, keeping original mouth:',art.path);
   warned.add(art.path);
  }
  const {mouth:unused,...original}=art;
  return original;
 }
 for(const s of timeline.scenes){
  if(!s.beats.some(b=>b.actors.some(forHost)))continue;
  const levels=Array(s.duration).fill('0');
  for(const a of s.audio){
   const pcm=samples(fileOf(a.path));
   insist(Math.ceil(pcm.length/800)===a.duration,'Voice length differs from timeline: '+a.path);
   const track=mouthLevels(pcm,a.duration);
   for(let f=0;f<track.length;f++)levels[a.from+f]=track[f];
  }
  // Only borrow measured, registered art from this scene or an earlier one.
  for(const b of s.beats){
   for(const a of [...b.actors,...b.motion.actions].filter(forHost)){
    const p=a.art;
    if(p&&neutral.has(p.sha256)&&registered.get(p.path)===p.sha256)
     history.pool.set(p.sha256,p);
   }
  }
  for(const b of s.beats){
   const actor=b.actors.find(forHost);
   if(!actor){
    if(b.voice?.role==='host')delete b.voice;
    continue;
   }
   const line=levels.slice(b.from,b.from+b.duration).join('');
   if(actor.autoPoses){
    insist(actor.autoPoses.every(p=>registered.get(p.path)===p.sha256)&&
     !actor.poseLocked&&b.actors.length===1&&!b.props.length&&b.motion.actions.every(a=>a.kind==='reframe'),
     'Automatic poses require a registered presenter on a clean background');
    autoGestures(actor,b,line,history);
   }
   else arrange(actor,b,history,registered);
   b.voice={role:'host',levels:line,arranged:true};
   actor.art=withMouth(actor.art);
   for(const a of b.motion.actions.filter(forHost)){
    if(a.art)a.art=Array.isArray(a.art)?a.art.map(withMouth):withMouth(a.art);
    if(a.endArt)a.endArt=withMouth(a.endArt);
   }
  }
 }
 return timeline;
}
