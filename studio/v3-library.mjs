import fs from 'node:fs';
import path from 'node:path';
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
export function promoteLibrary(root,id,review,records){
 const list=sharedLibrary(root),byId=new Map(list.map(a=>[a.id,a]));
 for(const a of records){if(!review.media.some(m=>m.path===a.path&&m.sha256===a.sha256))continue;
  const prior=byId.get(a.id);if(prior){insist(prior.sha256===a.sha256,'Shared asset ID already exists: '+a.id);continue}
  const {requestHash,...record}=a;byId.set(a.id,{...record,status:'approved',episode:id,approvedFingerprint:review.fingerprint,license:a.provenance.license});
 }
 atomic(libraryFile(root),[...byId.values()]);return byId.size;
}
