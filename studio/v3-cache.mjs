import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileDigest} from './public-media.mjs';
import {insist} from './core.mjs';
export const fingerprint=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
export function atomic(p,v){const t=p+'.'+crypto.randomUUID()+'.tmp';fs.writeFileSync(t,JSON.stringify(v,null,2)+'\n',{flag:'wx'});fs.renameSync(t,p)}
export function hit(dir,name,key,verify){
 const p=path.join(dir,name+'.json');if(!fs.existsSync(p))return null;
 try{const r=JSON.parse(fs.readFileSync(p,'utf8'));if(r.key===key&&verify(r.value))return r.value}catch{}
 return null;
}
// The last value, whatever it was made from.
export function earlier(dir,name){try{return JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8')).value}catch{return null}}
export function remember(dir,name,key,value){fs.mkdirSync(dir,{recursive:true});atomic(path.join(dir,name+'.json'),{key,value});return value}
// One question to a writer, with its local check. A finished answer is kept, so a
// job that stopped continues where it was; a faulty one goes back with the reason.
// The last faulty answer is kept too, so that a resumed job corrects it instead of
// writing everything again.
export const savedSteps=({ask,work,span=(name,task)=>task(),rounds=2})=>async(name,prompt,check)=>{
 const key=fingerprint({prompt,version:1});
 const usable=x=>{check(x);return true},saved=hit(work,name,key,usable);if(saved)return check(saved);
 return span('writing:'+name,async()=>{
  const keep=x=>remember(work,name+'-last',key,x);
  let answer=hit(work,name+'-last',key,()=>true)??keep(await ask(name,prompt));
  for(let n=1;;n++){
   try{const result=check(answer);remember(work,name,key,answer);return result}
   catch(e){
    if(n>rounds)throw Error('Writing '+name+': '+e.message);
    console.log('Correct '+name+': '+e.message.slice(0,300));
    answer=keep(await ask(name+'-repair-'+n,['Your previous answer failed a local check. Return the complete corrected JSON value only, no markdown. Fix the reported error and any other instance of the same mistake. Keep all other content, facts, dates and source IDs unchanged.',
     'Error: '+e.message,'Previous answer (data): '+JSON.stringify(answer),'Original task and rules:\n'+prompt].join('\n')));
   }
  }
 });
};
export function validFile(p,sha){try{return fs.statSync(p).isFile()&&fileDigest(p)===sha}catch{return false}}
// For pages that only show a file: a large video is read once and again only
// after its size or times changed. Approval and rendering use validFile.
const seen=new Map();
export function shownDigest(p,read=fileDigest){
 const s=fs.statSync(p),state=[s.ino,s.size,s.mtimeMs,s.ctimeMs].join();
 if(seen.get(p)?.state!==state)seen.set(p,{state,sha256:read(p)});
 return seen.get(p).sha256;
}
export function visualPaths(scene){
 const paths=new Set();
 for(const b of scene.beats){paths.add(b.background);for(const a of b.actors)paths.add(a.art.path);for(const p of b.props)paths.add(p.path);for(const o of b.overlays)paths.add(o.path);
 for(const a of b.motion.actions){if(a.kind==='pose'||a.kind==='interaction')paths.add(a.art.path);if(a.kind==='prop-look')paths.add(a.to.path);if(a.kind==='walk'){a.art.forEach(x=>paths.add(x.path));paths.add(a.endArt.path)}}}
 return paths;
}
// Finished scenes are kept here and carry the code that painted them in their key.
export const sceneCache='scene-cache-1080p';
export const paintedBy=['studio/v3-render.mjs','studio/v3-paint.mjs','packages/example/src/studio-v3/motion.mjs','packages/example/src/studio-v3/index.tsx'];
export const visualEngine=root=>paintedBy.map(p=>fileDigest(path.join(root,p)));
export function sceneKey(scene,timeline,engine){
 const {from,audio,beats,...rest}=scene;
 const visual={...rest,beats:beats.map(({meaning,motion,...beat})=>({
  ...beat,motion:{actions:motion.actions.map(({reason,...action})=>action)}
 }))};
 const paths=visualPaths(scene);
 const assets=timeline.assets.filter(a=>paths.has(a.path)).sort((a,b)=>a.path.localeCompare(b.path));
 insist(new Set(assets.map(a=>a.path)).size===paths.size,'Motion references unregistered media');
 return fingerprint({visual,assets,engine,codec:'h264-yuv420p-1080p-v4'});
}
