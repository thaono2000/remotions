import fs from 'node:fs';
import path from 'node:path';
import {safeMediaPath} from './public-media.mjs';
import {safeId,insist} from './core.mjs';
import {atomic,validFile,fingerprint} from './v3-cache.mjs';
const libraryFile=root=>path.join(root,'studio/factory-library.local.json');
export function sharedLibrary(root){
 const file=libraryFile(root);if(!fs.existsSync(file))return [];
 const list=JSON.parse(fs.readFileSync(file,'utf8'));insist(Array.isArray(list),'Invalid factory library');
 return list.filter(a=>{try{
  safeId(a.id);safeId(a.episode);
  insist(a.status==='approved'&&a.episode.startsWith('AUTO-'),'Invalid shared asset');
  const folder=path.join(root,'studio/projects',a.episode,'factory'),approval=JSON.parse(fs.readFileSync(path.join(folder,'approval.json'),'utf8')),review=JSON.parse(fs.readFileSync(path.join(folder,'review.json'),'utf8'));
  const {fingerprint:reviewHash,...payload}=review;return fingerprint(payload)===reviewHash&&approval.fingerprint===a.approvedFingerprint&&review.fingerprint===approval.fingerprint&&review.media.some(m=>m.path===a.path&&m.sha256===a.sha256)&&a.path.startsWith('studio/projects/'+a.episode+'/assets/')&&validFile(path.join(root,a.path),a.sha256);
 }catch{return false}});
}
export function promoteLibrary(root,id,review,records,requests=[]){
 const list=sharedLibrary(root),byId=new Map(list.map(a=>[a.id,a]));
 for(const a of records){if(!review.media.some(m=>m.path===a.path&&m.sha256===a.sha256))continue;
  const prior=byId.get(a.id);
  // Two episodes made side by side may both name a picture the same way. The
  // first one approved keeps the name; the finished video is not affected.
  if(prior){if(prior.sha256!==a.sha256)console.warn('Library keeps the earlier '+a.id);continue}
  const {requestHash,...record}=a,shows=requests.find(r=>r.id===a.id)?.prompt?.slice(0,400);byId.set(a.id,{...record,...(shows?{description:shows}:{}),status:'approved',episode:id,approvedFingerprint:review.fingerprint,license:a.provenance.license});
 }
 atomic(libraryFile(root),[...byId.values()]);return byId.size;
}

// A local channel may already have approved poses outside the WWI registry.
// Pin the exact rows in the episode snapshot. Never infer approval from a filename.
export function localHost(root,existing){
 const manifest=path.join(root,'studio/news-host.local.json');
 if(!fs.existsSync(manifest))return [];
 const {assets}=JSON.parse(fs.readFileSync(manifest,'utf8'));
 insist(Array.isArray(assets)&&assets.length>0,'Expected a local Host registry with assets');
 const known=new Map(existing.map(a=>[a.id,a]));
 const poses=new Map(existing.filter(a=>a.identity==='news-host'&&['approved','locked','approved-unused'].includes(a.status)).map(a=>[a.pose,a]));
 const added=[];
 for(const a of assets){
  safeId(a.id);safeId(a.pose);
  insist(a.category==='character-cutout'&&a.identity==='news-host'&&a.alpha===true&&
   ['approved','locked','approved-unused'].includes(a.status)&&['M-meme-cutout','R-illustrated','M-large-head'].includes(a.styleFamily),
   'Only approved news-host cutouts are allowed in the local Host registry');
  const relative=safeMediaPath(a.path);
  const png=fs.realpathSync(path.join(root,relative));
  insist(png===path.join(fs.realpathSync(root),relative)&&/\.png$/i.test(relative)&&validFile(png,a.sha256),'Host file or hash mismatch '+a.id);
  const header=Buffer.alloc(33),fd=fs.openSync(png,'r');
  try{insist(fs.readSync(fd,header,0,33,0)===33,'Truncated Host PNG')}finally{fs.closeSync(fd)}
  insist(header.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&
   header.readUInt32BE(16)===a.width&&header.readUInt32BE(20)===a.height,'Incorrect Host PNG dimensions '+a.id);
  const previous=known.get(a.id);
  insist(!previous||previous.identity===a.identity&&previous.pose===a.pose&&previous.sha256===a.sha256&&poses.has(a.pose),'Conflicting Host ID '+a.id);
  insist(!poses.has(a.pose)||poses.get(a.pose).sha256===a.sha256,'Conflicting Host pose '+a.pose);
  insist([...poses.values()].every(p=>p.styleFamily===a.styleFamily),'Host style drift');
  if(!previous&&!poses.has(a.pose))added.push(a);
  known.set(a.id,a);poses.set(a.pose,a);
 }
 return added;
}
