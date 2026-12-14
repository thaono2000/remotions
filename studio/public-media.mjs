import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {insist} from './core.mjs';

// staticFile() paths are relative to this isolated public directory, not cwd.
export function safeMediaPath(value){
  insist(typeof value==='string'&&value.length>0&&!value.startsWith('/')&&!value.includes('\\')&&!value.includes('\0')&&!/^[A-Za-z]:/.test(value),'Invalid media path: '+value);
  const parts=value.split('/');
  insist(parts.every(p=>p&&p!=='.'&&p!=='..'&&!p.startsWith('.')),'Unsafe media path: '+value);
  insist(parts[0]==='assets'||(parts[0]==='studio'&&parts[1]==='projects'&&parts.length>=5&&['audio','assets'].includes(parts[3])),'Media outside permitted directories: '+value);
  insist(/\.(png|jpg|jpeg|webp|svg|wav)$/i.test(value),'Unsupported media extension: '+value);
  return value;
}
export function collectMedia(timeline,audio=[]){
  const records=new Map();
  for(const item of [...timeline.assets,...audio]){
    const key=safeMediaPath(item.path);
    insist(/^[a-f0-9]{64}$/.test(item.sha256),'Missing media hash: '+key);
    insist(!records.has(key)||records.get(key).sha256===item.sha256,'Conflicting media hashes: '+key);
    records.set(key,{path:key,sha256:item.sha256});
  }
  const need=p=>insist(records.has(safeMediaPath(p)),'Unregistered media path: '+p);
  for(const scene of timeline.scenes){
    for(const beat of scene.beats){
      need(beat.background);
      for(const a of beat.actors){need(a.path);if(a.pose)need(a.pose.path)}
      for(const o of beat.overlays)need(o.path);
      for(const p of beat.props)need(p.path);
    }
    for(const a of scene.audio)need(a.path);
  }
  return [...records.values()];
}
export function fileDigest(filename){
  const h=crypto.createHash('sha256'),fd=fs.openSync(filename,'r'),buf=Buffer.alloc(1024*1024);
  try{let n;while((n=fs.readSync(fd,buf,0,buf.length,null))>0)h.update(buf.subarray(0,n));}finally{fs.closeSync(fd)}
  return h.digest('hex');
}
export function withPublicMedia(root,timeline,audio,callback,stagePlan=timeline){
  const canonicalRoot=fs.realpathSync(root),records=collectMedia(timeline,audio);
  // Validate every original input even when a verified scene is already cached.
  // Only uncached silent scenes need files copied into Remotion's public dir.
  const staged=stagePlan===timeline?records:collectMedia(stagePlan);
  const needed=new Map(staged.map(r=>[r.path,r.sha256]));
  const registered=new Map(records.map(r=>[r.path,r.sha256]));
  for(const [media,sha] of needed)insist(registered.get(media)===sha,'Staging plan differs from registered media: '+media);
  const work=fs.mkdtempSync(path.join(os.tmpdir(),'remotion-studio-v1-'));
  try{
    const publicDir=path.join(work,'public');fs.mkdirSync(publicDir);
    for(const item of records){
      const source=fs.realpathSync(path.join(canonicalRoot,item.path));
      const relative=path.relative(canonicalRoot,source);
      insist(relative&&!relative.startsWith('..'+path.sep)&&relative!=='..'&&!path.isAbsolute(relative)&&fs.statSync(source).isFile(),'Media escapes repository: '+item.path);
      insist(relative.split(path.sep).join('/')===item.path,'Media symlink or noncanonical path: '+item.path);
      insist(fileDigest(source)===item.sha256,'Source media hash mismatch: '+item.path);
      if(!needed.has(item.path))continue;
      const destination=path.join(publicDir,item.path);
      fs.mkdirSync(path.dirname(destination),{recursive:true});
      fs.copyFileSync(source,destination,fs.constants.COPYFILE_EXCL);
      insist(fileDigest(destination)===item.sha256,'Staged media hash mismatch: '+item.path);
    }
    const props=path.join(work,'props.json');
    fs.writeFileSync(props,JSON.stringify({timeline:stagePlan},null,2));
    console.log('Staged '+needed.size+' verified media files in '+publicDir);
    return callback({publicDir,props,records:staged});
  }finally{fs.rmSync(work,{recursive:true,force:true})}
}
