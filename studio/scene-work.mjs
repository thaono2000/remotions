import fs from 'node:fs';
import path from 'node:path';

// Read-only. Directing takes the longest and says nothing until its last scene is
// done. The files it leaves tell for each scene whether it is directed, being
// directed or being looked at, and which frames the director looked at last.
const names=p=>{try{return fs.readdirSync(p)}catch{return []}};
const time=p=>{try{return fs.statSync(p).mtimeMs}catch{return 0}};
// An input file never changes once written, so its pictures are read only once.
const looked=new Map();
function pictures(file,at){
 const known=looked.get(file);if(known?.at===at)return known.list;
 let list=[];try{list=(JSON.parse(fs.readFileSync(file,'utf8')).images??[]).map(x=>x.path).filter(x=>typeof x==='string')}catch{/* Still being written: read again next time. */return []}
 looked.set(file,{at,list});return list;
}
const asked=/^(acting|review)-(SC\d+)(?:-[\w-]+)?-input\.json$/;
export function sceneWork(dir,{active=false,started=null}={}){
 const acting=path.join(dir,'factory/acting'),since=active&&started?Date.parse(started):Infinity,scenes=new Map(),frames=new Map();
 const own=id=>{if(!scenes.has(id))scenes.set(id,{at:0,file:''});return scenes.get(id)};
 const files=names(acting).map(f=>[f,asked.exec(f)]).filter(([,m])=>m).map(([f,m])=>({f,kind:m[1],id:m[2],at:time(path.join(acting,f))})).sort((a,b)=>a.at-b.at);
 for(const {f,kind,id,at} of files){
  Object.assign(own(id),{at,kind,file:f});
  // A later run uses the same folders again, so a folder belongs to whoever looked last.
  if(kind==='review')for(const p of pictures(path.join(acting,f),at).slice(0,1)){frames.set(path.dirname(p),id);own(id).stills=path.dirname(p)}
 }
 for(const f of names(path.join(dir,'factory/checkpoints'))){const id=/^acting-(SC\d+)\.json$/.exec(f)?.[1];if(id)own(id).made=time(path.join(dir,'factory/checkpoints',f))}
 const view={};
 for(const [id,s] of scenes){
  const now=s.at>=since&&s.at>(s.made??0),fix=Number(/-fix-(\d+)-input/.exec(s.file)?.[1]??0);
  view[id]={at:Math.max(s.at,s.made??0),state:now?s.kind==='review'?'checking':'directing':s.made?'made':'tried',fix:now?fix:0,
   shot:s.stills&&frames.get(s.stills)===id&&path.dirname(s.stills)===acting?s.stills:null};
 }
 return view;
}
// The frame in the middle of the scene stands for it.
export function sceneShot(dir,id){
 const folder=sceneWork(dir)[id]?.shot,list=folder?names(folder).filter(f=>/^\d+\.jpg$/.test(f)).sort((a,b)=>parseInt(a)-parseInt(b)):[];
 return list.length?path.join(folder,list[Math.floor(list.length/2)]):null;
}
const directing=['DIRECTOR_QA','ALIGNMENT_REPAIR'],writing=['CREATED','PREFLIGHT','RESEARCH','WRITING','SCRIPT_REPAIR','SCRIPT_READY'];
export function addSceneWork(view,dir){
 // A finished review shows its own pictures.
 if(view.review||view.final||!view.scenes?.length)return view;
 // Without its review a finished episode is directed again from the start.
 // So is one whose script is being written again: older scenes belong to the older words.
 const stage=view.stage==='BLOCKED'?view.stages?.findLast(x=>x.stage!=='BLOCKED')?.stage:view.stage,words=time(path.join(dir,'factory/script-approval.json'));
 const work=stage==='REVIEW_READY'||writing.includes(stage)?{}:sceneWork(dir,view);
 for(const s of view.scenes){const w=work[s.id];if(!w||w.at<words)continue;s.work=w.state;if(w.fix)s.fix=w.fix;if(w.shot)s.shot=Math.round(time(w.shot))}
 if(view.active&&directing.includes(view.stage)&&!view.progress){
  const done=view.scenes.filter(s=>s.work==='made').length,now=view.scenes.filter(s=>['directing','checking'].includes(s.work)).map(s=>s.id);
  view.progress={percent:Math.min(99,Math.floor(done/view.scenes.length*100)),label:`Đã đạo diễn ${done}/${view.scenes.length} cảnh`+(now.length?' · đang làm '+now.join(', '):'')};
 }
 return view;
}
