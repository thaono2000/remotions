import fs from 'node:fs';
import path from 'node:path';
import {fingerprint,sceneKey,sceneCache,visualEngine} from './v3-cache.mjs';

// Read-only. Progress is counted from finished files on disk, so it is right
// for runs started from the dashboard and from the command line alike. Steps
// done by one long AI answer have nothing to count and return null.
const read=p=>{try{return JSON.parse(fs.readFileSync(p,'utf8'))}catch{return null}};
const time=p=>{try{return fs.statSync(p).mtimeMs}catch{return 0}};
const names=p=>{try{return fs.readdirSync(p)}catch{return []}};
// 100% belongs to a finished step, never to one that is still running.
const share=(done,total)=>Math.min(99,Math.floor(done/total*100));

function pictures(dir,draft){
 const files=names(path.join(dir,'factory/image-cache'));
 return draft.assets.filter(a=>files.some(f=>f.startsWith(a.id+'-')&&/^[0-9a-f]{20}\.json$/.test(f.slice(a.id.length+1)))).length;
}
function voices(dir,groups){
 const m=read(path.join(dir,'audio/manifest.json'));
 const [script,voice,pron]=['script','voice.config','pronunciation'].map(n=>read(path.join(dir,n+'.json')));
 // Until Ryan starts, the manifest still describes the previous script.
 if(!m||m.inputFingerprint!==fingerprint({script,voice,pron,purpose:'factory-draft'}))return 0;
 return groups.filter(g=>m.groups?.[g.id]).length;
}
function aligned(dir,groups){
 // Only recordings newer than the last complete alignment still need listening.
 const since=time(path.join(dir,'factory/alignment.json')),cache=path.join(dir,'factory/alignment-cache');
 const needed=groups.filter(g=>time(path.join(dir,'audio',g.id+'.wav'))>since).length;
 const heard=names(cache).filter(f=>/^[0-9a-f]{64}\.json$/.test(f)&&time(path.join(cache,f))>since).length;
 return groups.length-needed+Math.min(needed,heard);
}
function rendered(dir,d,plan,engine){
 const f=path.join(dir,'factory'),timeline=time(path.join(dir,'timeline.json'));
 // The new timeline is written once the AI has finished changing the scenes.
 if(d.status.stage==='RENDER_REPAIR'&&timeline<=time(path.join(f,'render-qa-before-repair.json')))return null;
 const cache=path.join(dir,'renders',sceneCache);
 const started=Date.parse(d.status.updatedAt),scenes={};
 let frames=0,done=0,count=0,current=null;
 for(const s of plan.scenes){
  const key=sceneKey(s,plan,engine),meta=path.join(cache,key+'.json');
  frames+=s.duration;
  if(read(meta)?.key===key&&fs.existsSync(path.join(cache,key+'.mp4'))){
   done+=s.duration;count++;
   scenes[s.id]=time(meta)>=started?'built':'cache';
  }else{
   scenes[s.id]=current?'waiting':'rendering';
   current??=s.id;
  }
 }
 return {percent:share(done,frames),scenes,current,
  label:current?`Đã dựng ${count}/${plan.scenes.length} cảnh · đang dựng ${current}`:`Đã dựng đủ ${count} cảnh · đang ghép và soát video`};
}
export function stepProgress(dir,d,plan,engine){
 const stage=d.status.stage,groups=d.draft?.script?.groups??[];
 if(stage==='RESEARCH'){
  const work=path.join(dir,'factory/research-v3'),parts=['news','social','channels','verified'];
  const done=fs.existsSync(path.join(work,'result.json'))?4:parts.filter(n=>fs.existsSync(path.join(work,n+'.json'))).length;
  return {percent:share(done,4),label:done<3?`Đã tìm ${done}/3 nhóm nguồn`:done===3?'Đủ 3 nhóm nguồn · đang kiểm chứng':'Đã kiểm chứng nguồn'};
 }
 if(stage==='WRITING'){
  // Long episodes are written in parts: outline, chapters, one edit, scenes.
  const work=path.join(dir,'factory/writing'),total=read(path.join(work,'parts.json'))?.value?.total,files=names(work);
  // Beside a finished script a job writes no chapters; it may look for other theories.
  if(d.draft&&/real photographs/.test(d.status.message))return {percent:null,label:'Đang tìm ảnh thật được phép dùng'};
  if(d.draft)return /other theories/.test(d.status.message)?{percent:null,label:'Đang tìm 5 giả thuyết khác'}:null;
  // The theories come first, then the outline, which takes the longest.
  if(!total)return files.length?fs.existsSync(path.join(dir,'factory/theories.json'))?{percent:6,label:'Đã có 5 giả thuyết · đang lên dàn ý'}:{percent:2,label:'Đang suy luận giả thuyết từ các dữ kiện'}:null;
  const n=re=>files.filter(f=>re.test(f)).length,half=(total-2)/2,told=n(/^narration-\d+\.json$/),edited=n(/^edit\.json$/),shown=n(/^scenes-\d+-checked\.json$/);
  return {percent:share(1+told+edited+shown,total+1),label:told<half?`Đã viết ${told}/${half} chương`:!edited?`Đủ ${half} chương · đang ghép cho liền mạch`:shown<half?`Đã phân cảnh ${shown}/${half} phần`:'Đang duyệt thử toàn bộ cảnh'};
 }
 if(stage==='ASSETS_AND_VOICE'&&groups.length){
  const total=d.draft.assets?.length??0,drawn=total?pictures(dir,d.draft):0,spoken=voices(dir,groups);
  const early=read(path.join(dir,'factory/early-render.json'));
  if(early?.total===d.draft.scenes?.length&&early.total>0){
   const count=drawn+spoken+early.aligned+early.cached;
   const label=[total&&`Hình ${drawn}/${total}`,`Giọng ${spoken}/${groups.length}`,`Khớp lời ${early.aligned}/${groups.length}`,`Dựng trước ${early.cached}/${early.total} cảnh`];
   return {percent:share(count,total+2*groups.length+early.total),label:label.filter(Boolean).join(' · ')};
  }
  return {percent:share(drawn+spoken,total+groups.length),label:`${total?`Hình ${drawn}/${total} · `:''}Giọng đọc ${spoken}/${groups.length}`};
 }
 if(stage==='ALIGNMENT'&&groups.length){
  const done=aligned(dir,groups);
  return {percent:share(done,groups.length),label:`Đã khớp ${done}/${groups.length} đoạn lời`};
 }
 if(plan&&['REVIEW_RENDER','RENDER_REPAIR'].includes(stage))return rendered(dir,d,plan,engine);
 return null;
}
// A bar is a help, never a reason to hide the board.
export function addProgress(view,dir,d,plan,root){
 if(!view.active)return view;
 try{view.progress=stepProgress(dir,d,plan,plan&&visualEngine(root))}catch{view.progress=null}
 if(view.progress?.scenes)for(const s of view.scenes)s.media=view.progress.scenes[s.id]??s.media;
 return view;
}
