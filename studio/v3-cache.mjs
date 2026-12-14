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
export function remember(dir,name,key,value){fs.mkdirSync(dir,{recursive:true});atomic(path.join(dir,name+'.json'),{key,value});return value}
export function validFile(p,sha){try{return fs.statSync(p).isFile()&&fileDigest(p)===sha}catch{return false}}
export function visualPaths(scene){
 const paths=new Set();
 for(const b of scene.beats){paths.add(b.background);for(const a of b.actors)paths.add(a.art.path);for(const p of b.props)paths.add(p.path);for(const o of b.overlays)paths.add(o.path);
 for(const a of b.motion.actions){if(a.kind==='pose'||a.kind==='interaction')paths.add(a.art.path);if(a.kind==='walk'){a.art.forEach(x=>paths.add(x.path));paths.add(a.endArt.path)}}}
 return paths;
}
export function sceneKey(scene,timeline,scale,engine){
 const {from,audio,beats,...rest}=scene;
 const visual={...rest,beats:beats.map(({meaning,motion,...beat})=>({
  ...beat,motion:{actions:motion.actions.map(({reason,...action})=>action)}
 }))};
 const paths=visualPaths(scene);
 const assets=timeline.assets.filter(a=>paths.has(a.path)).sort((a,b)=>a.path.localeCompare(b.path));
 insist(new Set(assets.map(a=>a.path)).size===paths.size,'Motion references unregistered media');
 return fingerprint({visual,assets,scale,engine,codec:'h264-yuv420p-v3'});
}
