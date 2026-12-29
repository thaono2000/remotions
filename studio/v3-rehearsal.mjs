import fs from 'node:fs';
import {planTimeline} from './core.mjs';
import {buildBoard,settingOf} from './factory-core.mjs';
import {compileMotion,fitLayout} from './v3-motion.mjs';
import {estimateActivity,lowActivity,requireActivity} from './v3-qa.mjs';
import {shotList} from './v3-director.mjs';
import {storyReport} from './v3-story.mjs';

// The one way scenes become a timeline, for the rehearsal and for the real voice.
// measure(ids) returns the foot and hand positions of the listed characters.
export function compileDraft({draft,words,audio,index,project,measure,looks={},opening=true,activity=true}){
 const plain=buildBoard(draft,words,audio),anchors=measure(actorIds(plain)),board=fitLayout(plain,index,anchors);
 const base=planTimeline(project,draft.script,board,audio,index,{allowReviewCandidates:true});
 const compiled=compileMotion(base,board,words,index,anchors,draft.sources.map(s=>s.id),{opening,looks});
 if(activity)requireActivity(compiled.timeline);
 markChapters(compiled.timeline,draft.script);
 return {board,...compiled};
}
// Shows the viewer which chapter of the story this is. It changes only at the
// beginning of a chapter, so a still picture stays still.
export function markChapters(timeline,{groups,story}){
 const order=new Map(groups.map((g,i)=>[g.id,i])),starts=(story?.phases??[]).map(p=>order.get(p.group)).filter(i=>i!==undefined).sort((a,b)=>a-b).filter((v,i,l)=>!i||v>l[i-1]);
 if(starts.length<3||starts.length>10)return;
 for(const s of timeline.scenes)for(const b of s.beats){
  const at=order.get(s.audio.find(c=>b.id.startsWith(c.id+'-'))?.id);
  if(at!==undefined)b.marker={index:Math.max(1,starts.filter(v=>v<=at).length),count:starts.length};
 }
}
export function actorIds(board){
 const ids=new Set();
 for(const s of board.scenes)for(const g of s.groups)for(const b of g.beats){
  for(const a of b.actors??[])ids.add(a.asset);
  for(const a of b.motion?.actions??[]){
   if(a.kind==='pose'||a.kind==='interaction')ids.add(a.asset);
   if(a.kind==='walk'){for(const id of a.assets??[])ids.add(id);ids.add(a.endAsset)}
  }
 }
 return ids;
}

// Ryan's pace, measured on 24 recorded groups of three episodes (2026-12-24).
// A group can be about a fifth faster or slower, so scenes must hold in all three.
const paces=[['',1],['If Ryan reads faster: ',.85],['If Ryan reads slower: ',1.2]];
// The same rule as tempo_factor() in voice.py.
const {tempo}=JSON.parse(fs.readFileSync(new URL('./ryan.config.json',import.meta.url)));
const faster=(words,seconds)=>tempo?Math.min(tempo.max,Math.max(tempo.min,tempo.wordsPerMinute/(words/seconds*60))):1;
export function estimatedSpeech(groups,factor=1){
 const words={},audio={};
 for(const g of groups){
  let at=0;
  words[g.id]=g.en.trim().replace(/([—–])(?=\S)/g,'$1 ').split(/\s+/).map(word=>{
   const count=re=>(word.match(re)??[]).length,start=at;
   const spoken=.02+.074*count(/\p{L}/gu)+.25*count(/\d/g)+(/^[A-Z]{2,5}\W*$/.test(word)?.12*count(/[A-Z]/g):0);
   at+=(spoken+(/[.!?]["”’)]*$/.test(word)?.45:/[,;:—–]$/.test(word)?.4:0))*factor;
   return {word:' '+word,start,end:start+spoken*factor,probability:1};
  });
  const speed=faster(words[g.id].length,at);at/=speed;for(const w of words[g.id]){w.start/=speed;w.end/=speed}
  audio[g.id]={path:'estimate/'+g.id+'.wav',sampleRate:24000,samples:Math.max(800,Math.ceil(at*30)*800),sha256:'0'.repeat(64)};
 }
 return {words,audio};
}

// Pictures that are not drawn yet stand in as a similar existing one.
export function standIns(requested,index){
 const all=new Map(index),like=new Map(),existing=[...index.values()];
 const host=existing.find(a=>a.identity==='news-host'&&a.pose==='idle');
 for(const a of requested){
  if(index.has(a.id))continue; // Already drawn.
  const reference=index.get(like.get(a.referenceId)??a.referenceId);
  const suitable=x=>a.category==='character-cutout'?x?.category==='character-cutout'&&x.alpha:a.category==='background'?x?.category==='background':x?.category==='prop'&&x.alpha;
  const base=suitable(reference)?reference:a.category==='character-cutout'?host:existing.find(suitable);
  like.set(a.id,base?.id);
  const size=a.category==='background'?{width:1672,height:941}:a.category==='prop'?settingOf(a).ship?{width:2172,height:724}:{width:1448,height:1086}:{width:base.width,height:base.height};
  all.set(a.id,{id:a.id,category:a.category,identity:a.identity??null,pose:a.pose??null,styleFamily:a.styleFamily??(a.category==='background'?'P-painterly-environment':'R-illustrated'),...size,alpha:a.category!=='background',path:'not-drawn/'+a.id+'.png',sha256:'0'.repeat(64),status:'review-candidate'});
 }
 return {index:all,like};
}

// Runs the checks that normally wait for the recorded voice on an estimated one.
// Returns problems by scene, so a repair can leave the good scenes alone.
// `faults` counts what is wrong inside a scene. Findings about the whole part,
// such as too little movement, have none: a repair is not judged by them.
export function rehearse({draft,index,project,measure,opening=true,story=false}){
 const stand=standIns(draft.assets??[],index),groups=new Map(draft.script.groups.map(g=>[g.id,g])),problems=new Map(),faults=new Map(),lively=[];
 const add=(id,message)=>{const list=problems.get(id)??problems.set(id,[]).get(id);if(!list.includes(message))list.push(message)};
 const positions=ids=>{
  const drawn=[...ids].filter(id=>!stand.like.has(id)),borrowed=[...ids].filter(id=>stand.like.has(id)),real=measure(new Set([...drawn,...borrowed.map(id=>stand.like.get(id))]));
  // The hand of a borrowed picture says nothing about the one to be drawn.
  return {...Object.fromEntries(drawn.map(id=>[id,real[id]])),...Object.fromEntries(borrowed.map(id=>[id,{...real[stand.like.get(id)],grip:undefined,sha256:stand.index.get(id).sha256}]))};
 };
 const spoken=paces.map(([note,factor])=>[note,estimatedSpeech(draft.script.groups,factor)]);
 const common={index:stand.index,project,measure:positions};
 for(const [i,scene] of draft.scenes.entries()){
  const fault=message=>{add(scene.id,message);faults.set(scene.id,problems.get(scene.id).length)};
  const part={...draft,scenes:[scene],script:{groups:scene.groups.map(g=>groups.get(g.id))}},named=new Set();
  for(const [note,speech] of spoken){
   try{
    const {timeline}=compileDraft({...common,...speech,draft:part,opening:opening&&!i,activity:false});
    if(note)continue;
    lively.push({scene:scene.id,frames:timeline.scenes.reduce((n,s)=>n+s.duration,0),activeFraction:estimateActivity(timeline).activeFraction});
    for(const x of shotList(timeline,part.script,speech.words,stand.index).issues)fault(x.beat+': '+x.message);
   }catch(error){
    for(const message of error.message.split(' | ')){
     // One beat is reported once, at the normal pace if possible.
     const beat=scene.groups.flatMap(g=>(g.beats??[]).map(b=>g.id+'-'+b.id)).find(id=>message.includes(id));
     if(note&&beat&&named.has(beat))continue;
     if(beat)named.add(beat);
     fault(note+message);
    }
   }
  }
 }
 // Reported together with the faults, so that one correction settles both.
 const total=lively.reduce((n,s)=>n+s.frames,0),share=total?lively.reduce((n,s)=>n+s.activeFraction*s.frames,0)/total:1;
 if(share<.22)for(const s of lively)if(s.activeFraction<.22)add(s.scene,lowActivity(share,[s]));
 if(!problems.size)try{
  const [,speech]=spoken[0],{timeline}=compileDraft({...common,...speech,draft,opening});
  if(story){
   const {shots}=shotList(timeline,draft.script,speech.words,stand.index);
   for(const x of storyReport(timeline,draft.script,speech.words,shots).issues)add(x.scene,x.beat+': '+x.message);
  }
 }catch(error){for(const id of error.scenes?.length?error.scenes:draft.scenes.map(s=>s.id))add(id,error.message)}
 return [...problems].map(([scene,list])=>({scene,message:list.join(' | '),faults:faults.get(scene)??0}));
}
