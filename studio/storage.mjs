import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {insist,safeId} from './core.mjs';

// Disk space of Factory episodes. Deleting moves the folder to the Trash of
// this Mac, so a wrong click can be undone until the Trash is emptied.
const projects=root=>path.join(root,'studio/projects');
const episodes=root=>fs.existsSync(projects(root))?fs.readdirSync(projects(root),{withFileTypes:true}).filter(e=>e.isDirectory()&&e.name.startsWith('AUTO-')).map(e=>e.name):[];
const stage=dir=>{try{return JSON.parse(fs.readFileSync(path.join(dir,'factory/status.json'),'utf8')).stage}catch{return null}};
function size(dir){
 let total=0;for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())total+=size(p);else if(e.isFile())total+=fs.statSync(p).size}
 return total;
}
// Scenes of earlier versions. The list that joined the last video names the
// scenes still in use. An unfinished episode keeps all: a resume needs them.
function leftovers(dir){
 const renders=path.join(dir,'renders'),found=[];
 if(!['REVIEW_READY','COMPLETED'].includes(stage(dir))||!fs.existsSync(renders))return found;
 for(const name of ['scene-cache-540p','scene-cache-1080p']){
  const cache=path.join(renders,name);if(!fs.existsSync(cache))continue;
  const files=fs.readdirSync(cache),lists=files.filter(f=>/^concat-\w+\.txt$/.test(f));if(!lists.length)continue;
  const used=new Set(lists.flatMap(f=>[...fs.readFileSync(path.join(cache,f),'utf8').matchAll(/^file '([a-f0-9]+)\.mp4'$/gm)].map(m=>m[1])));
  if(!used.size||[...used].some(k=>!files.includes(k+'.mp4')))continue;
  for(const f of files){const key=/^([a-f0-9]{64})\.(mp4|json)$/.exec(f)?.[1];if(key&&!used.has(key))found.push(path.join(cache,f))}
 }
 return found;
}
const freeSpace=root=>{try{const d=fs.statfsSync(root);return d.bavail*d.bsize}catch{return null}};
export function storage(root){
 return {free:freeSpace(root),episodes:Object.fromEntries(episodes(root).map(id=>{const dir=path.join(projects(root),id);return [id,{bytes:size(dir),leftover:leftovers(dir).reduce((n,p)=>n+fs.statSync(p).size,0)}]}))};
}
export function cleanLeftovers(root){
 let bytes=0,files=0;
 for(const id of episodes(root))for(const p of leftovers(path.join(projects(root),id))){bytes+=fs.statSync(p).size;files++;fs.rmSync(p)}
 return {bytes,files};
}
const toTrash=dir=>{
 const r=spawnSync('/usr/bin/trash',[dir],{encoding:'utf8',timeout:60000});
 insist(r.status===0&&!fs.existsSync(dir),'Không chuyển được vào Thùng rác: '+(r.error?.message||r.stderr?.trim()||'máy này không có lệnh trash'));
};
export function deleteEpisode(root,id,{trash=toTrash}={}){
 safeId(id);insist(episodes(root).includes(id),'Không tìm thấy tập này');
 const dir=path.join(projects(root),id);insist(!fs.existsSync(path.join(dir,'LOCK.json')),'Tập đã khóa, không xóa được');
 // Approved pictures are shared: another episode may show one of them.
 const own='studio/projects/'+id+'/';
 for(const other of episodes(root).filter(x=>x!==id))for(const f of ['registry.json','timeline.json','factory/review.json']){
  const p=path.join(projects(root),other,f);
  insist(!fs.existsSync(p)||!fs.readFileSync(p,'utf8').includes(own),'Tập '+other+' đang dùng hình của tập này. Xóa tập đó trước.');
 }
 const bytes=size(dir);trash(dir);return {id,bytes};
}
