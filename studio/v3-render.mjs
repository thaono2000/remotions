import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {run,digest} from './factory-providers.mjs';
import {safeId,insist} from './core.mjs';
import {withPublicMedia} from './public-media.mjs';
import {sceneKey,visualPaths,validFile,atomic} from './v3-cache.mjs';
const probe=p=>JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',p])).streams;
function verifyVideo(p,frames,scale,audio=false){
 const streams=probe(p),v=streams.find(x=>x.codec_type==='video'),a=streams.find(x=>x.codec_type==='audio');
 insist(v?.codec_name==='h264'&&v.width===1920*scale&&v.height===1080*scale&&v.r_frame_rate==='30/1'&&Number(v.nb_frames)===frames,'Incorrect video format/frame count: '+p);
 insist(audio?!!a&&Math.abs(Number(a.duration)-frames/30)<.15:!a,'Incorrect audio stream/duration: '+p);
}
export function validateMotionMedia(plan){
 const paths=new Set(plan.assets.map(a=>a.path));
 for(const s of plan.scenes)for(const b of s.beats){
  for(const a of b.actors)insist(paths.has(a.art.path)&&a.art.path===a.path,'Invalid base motion media');
  for(const a of b.motion.actions){if(a.kind==='pose'||a.kind==='interaction')insist(paths.has(a.art.path),'Unregistered motion pose');if(a.kind==='walk')for(const p of [...a.art,a.endArt])insist(paths.has(p.path),'Unregistered walk pose')}
 }
}
export function muxNarration(root,plan,audio,out){
 // Exactly 800 PCM samples/frame. Fractional-frame padding only.
 const fd=fs.openSync(out,'w');let total=0;
 try{for(const s of plan.scenes)for(const a of s.audio){
  const r=audio[a.id];insist(r&&r.path===a.path&&digest(path.join(root,r.path))===r.sha256,'Narration hash mismatch');
  const pcm=run('ffmpeg',['-v','error','-xerror','-i',path.join(root,r.path),'-f','s16le','-ac','1','-ar','24000','-'],{encoding:null,maxBuffer:128*1024*1024});
  insist(pcm.length===r.samples*2&&a.duration*800>=r.samples&&a.duration*800-r.samples<800,'Narration samples/frame mismatch');
  fs.writeFileSync(fd,pcm);fs.writeFileSync(fd,Buffer.alloc((a.duration*800-r.samples)*2));total+=a.duration*800;
 }}finally{fs.closeSync(fd)}
 insist(total===plan.duration*800,'Audio timeline mismatch');return total;
}
export function silentSubset(plan,scenes){
 const paths=new Set();
 for(const scene of scenes)for(const p of visualPaths(scene))paths.add(p);
 return {...plan,assets:plan.assets.filter(a=>paths.has(a.path)),scenes:scenes.map(scene=>({...scene,audio:[]}))};
}
// About half of the processor cores, at most five, so the Mac stays usable.
const renderThreads=Math.max(2,Math.min(5,Math.floor(os.cpus().length/2)));
export function renderScenes(root,plan,audio,out,mode,record,engine){
 insist(plan.motionVersion===3,'V3 render requires V3 motion plan');validateMotionMedia(plan);
 fs.mkdirSync(out,{recursive:true});const scale=mode==='final'?1:.5,cache=path.join(path.dirname(out),'scene-cache-'+(scale===1?'1080p':'540p'));fs.mkdirSync(cache,{recursive:true});
 const example=path.join(root,'packages/example'),entry=path.join(example,'src/studio-v3/index.tsx'),list=[];
 const pending=[];
 for(const scene of plan.scenes){
  safeId(scene.id);
  const key=sceneKey(scene,plan,scale,engine),name=key+'.mp4',p=path.join(cache,name),meta=path.join(cache,key+'.json');
  list.push("file '"+name+"'");
  let cached=false;
  try{
   const r=JSON.parse(fs.readFileSync(meta,'utf8'));
   if(r.key===key&&validFile(p,r.sha256)){
    verifyVideo(p,scene.duration,scale,false);
    cached=true;
   }
  }catch{/* Rebuild invalid or missing cache entries. */}
  if(cached)console.log('Verified scene cache hit '+scene.id);
  else pending.push({scene,key,p,meta});
 }
 const stagePlan=silentSubset(plan,pending.map(job=>job.scene));
 withPublicMedia(root,plan,Object.values(audio),({publicDir,props})=>{
  for(const {scene,key,p,meta} of pending){
   console.log('Rendering scene '+scene.id+' @ '+scale+'x');
   const temp=path.join(cache,key+'.part.mp4');
   try{
    run(process.env.STUDIO_BUNX||'bunx',['--no-install','remotion','render',entry,'STUDIO-'+scene.id,temp,'--props='+props,'--public-dir='+publicDir,'--scale='+scale,'--codec=h264','--pixel-format=yuv420p','--muted','--concurrency='+renderThreads,'--crf='+(scale===1?18:25),'--overwrite'],{cwd:example,timeout:3600000});
    verifyVideo(temp,scene.duration,scale,false);
    run('ffmpeg',['-v','error','-xerror','-i',temp,'-f','null','-']);
    fs.renameSync(temp,p);
    atomic(meta,{key,sha256:digest(p),frames:scene.duration});
   }finally{fs.rmSync(temp,{force:true})}
  }
 },stagePlan);
 const concat=path.join(cache,'concat-'+mode+'.txt');fs.writeFileSync(concat,list.join('\n')+'\n');
 const silent=path.join(out,'silent.mp4'),pcm=path.join(out,'narration.pcm'),dest=path.join(out,mode==='final'?'episode_1080p.mp4':'episode_540p.mp4'),temp=dest+'.part.mp4';
 try{run('ffmpeg',['-v','error','-xerror','-y','-f','concat','-safe','1','-i',concat,'-c','copy',silent]);verifyVideo(silent,plan.duration,scale,false);
  muxNarration(root,plan,audio,pcm);
  run('ffmpeg',['-v','error','-xerror','-y','-i',silent,'-f','s16le','-ar','24000','-ac','1','-i',pcm,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','128k','-movflags','+faststart',temp]);
  verifyVideo(temp,plan.duration,scale,true);run('ffmpeg',['-v','error','-xerror','-i',temp,'-map','0:v:0','-map','0:a:0','-f','null','-']);fs.renameSync(temp,dest);
 }finally{for(const p of [silent,pcm,temp])fs.rmSync(p,{force:true})}
 return [record(dest,mode==='final'?'YouTube master 1080p':'Full preview 540p')];
}
export function previewStills(root,plan,video,out,record){
 fs.mkdirSync(out,{recursive:true});const result=[];
 for(const s of plan.scenes){safeId(s.id);const b=s.beats[0],frame=s.from+b.from+Math.floor(b.duration/2),p=path.join(out,s.id+'.png');
  run('ffmpeg',['-v','error','-y','-ss',(frame/30).toFixed(6),'-i',video,'-frames:v','1','-threads','1',p]);insist(fs.existsSync(p),'Missing actual preview still');result.push(record(p,'Actual scene '+s.id))}
 return result;
}
