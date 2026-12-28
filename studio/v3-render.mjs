import fs from 'node:fs';
import path from 'node:path';
import {run,digest,localConfig} from './factory-providers.mjs';
import {renderThreads} from './v3-performance.mjs';
import {safeId,insist} from './core.mjs';
import {withPublicMedia} from './public-media.mjs';
import {sceneKey,sceneCache,visualPaths,validFile,atomic} from './v3-cache.mjs';
const probe=p=>JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',p])).streams;
function verifyVideo(p,frames,audio=false){
 const streams=probe(p),v=streams.find(x=>x.codec_type==='video'),a=streams.find(x=>x.codec_type==='audio');
 insist(v?.codec_name==='h264'&&v.width===1920&&v.height===1080&&v.r_frame_rate==='30/1'&&Number(v.nb_frames)===frames,'Incorrect video format/frame count: '+p);
 insist(audio?!!a&&Math.abs(Number(a.duration)-frames/30)<.15:!a,'Incorrect audio stream/duration: '+p);
}
export function validateMotionMedia(plan){
 const paths=new Set(plan.assets.map(a=>a.path));
 for(const s of plan.scenes)for(const b of s.beats){
  for(const a of b.actors)insist(paths.has(a.art.path)&&a.art.path===a.path,'Invalid base motion media');
  for(const a of b.motion.actions){if(a.kind==='pose'||a.kind==='interaction')insist(paths.has(a.art.path),'Unregistered motion pose');if(a.kind==='prop-look')insist(paths.has(a.to.path),'Unregistered object picture');if(a.kind==='walk')for(const p of [...a.art,a.endArt])insist(paths.has(p.path),'Unregistered walk pose')}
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
// A drawn scene enters the cache only when it is complete and can be decoded.
export function saveScene(cache,key,temp,frames){
 verifyVideo(temp,frames);
 run('ffmpeg',['-v','error','-xerror','-i',temp,'-f','null','-']);
 fs.renameSync(temp,path.join(cache,key+'.mp4'));
 atomic(path.join(cache,key+'.json'),{key,sha256:digest(path.join(cache,key+'.mp4')),frames});
}
// The recorded voice is quiet for YouTube. One steady gain lifts it to about -16 LUFS;
// the limiter only holds back single peaks and adds no delay, so words stay on their frames.
// It works at 96 kHz, because at 24 kHz it would miss peaks that lie between two samples.
export const LOUDNESS='aresample=96000,volume=12dB,alimiter=limit=0.7:level=disabled:attack=3:release=60:latency=1,aresample=24000';
// There is one video: the draft that is reviewed is the 1080p file to publish.
export function renderScenes(root,plan,audio,out,record,engine){
 insist(plan.motionVersion===3,'V3 render requires V3 motion plan');validateMotionMedia(plan);
 fs.mkdirSync(out,{recursive:true});const cache=path.join(path.dirname(out),sceneCache);fs.mkdirSync(cache,{recursive:true});
 const example=path.join(root,'packages/example'),entry=path.join(example,'src/studio-v3/index.tsx'),list=[];
 const pending=[];
 for(const scene of plan.scenes){
  safeId(scene.id);
  const key=sceneKey(scene,plan,engine),name=key+'.mp4',p=path.join(cache,name),meta=path.join(cache,key+'.json');
  list.push("file '"+name+"'");
  let cached=false;
  try{
   const r=JSON.parse(fs.readFileSync(meta,'utf8'));
   if(r.key===key&&validFile(p,r.sha256)){
    verifyVideo(p,scene.duration);
    cached=true;
   }
  }catch{/* Rebuild invalid or missing cache entries. */}
  if(cached)console.log('Verified scene cache hit '+scene.id);
  else pending.push({scene,key});
 }
 const threads=renderThreads(localConfig(root));
 const stagePlan=silentSubset(plan,pending.map(job=>job.scene));
 withPublicMedia(root,plan,Object.values(audio),({publicDir,props})=>{
  if(!pending.length)return;
  // A child process, because Remotion is asynchronous and this step is not.
  const job=path.join(path.dirname(props),'paint.json');
  fs.writeFileSync(job,JSON.stringify({entry,publicDir,props,cache,threads,scenes:pending.map(({scene,key})=>({id:scene.id,key}))}));
  run(process.execPath,[path.join(root,'studio/v3-paint.mjs'),job],{cwd:example,timeout:4*3600000,stdio:['ignore','inherit','pipe']});
 },stagePlan);
 const concat=path.join(cache,'concat-final.txt');fs.writeFileSync(concat,list.join('\n')+'\n');
 const silent=path.join(out,'silent.mp4'),pcm=path.join(out,'narration.pcm'),dest=path.join(out,'episode_1080p.mp4'),temp=dest+'.part.mp4';
 try{run('ffmpeg',['-v','error','-xerror','-y','-f','concat','-safe','1','-i',concat,'-c','copy',silent]);verifyVideo(silent,plan.duration);
  muxNarration(root,plan,audio,pcm);
  run('ffmpeg',['-v','error','-xerror','-y','-i',silent,'-f','s16le','-ar','24000','-ac','1','-i',pcm,'-map','0:v:0','-map','1:a:0','-c:v','copy','-af',LOUDNESS,'-c:a','aac','-b:a','128k','-movflags','+faststart',temp]);
  verifyVideo(temp,plan.duration,true);run('ffmpeg',['-v','error','-xerror','-i',temp,'-map','0:v:0','-map','0:a:0','-f','null','-']);fs.renameSync(temp,dest);
 }finally{for(const p of [silent,pcm,temp])fs.rmSync(p,{force:true})}
 return [record(dest,'Complete video 1080p')];
}
// Small pictures of single frames, painted by the same code as the video. A
// director looks at them before anything is rendered.
export function sceneStills(root,plan,frames,out,scale=1/3){
 const [scene]=plan.scenes,example=path.join(root,'packages/example');validateMotionMedia(plan);safeId(scene.id);
 insist(frames.every(f=>Number.isInteger(f)&&f>=0&&f<scene.duration),'Still outside the scene');
 fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
 withPublicMedia(root,silentSubset(plan,[scene]),[],({publicDir,props})=>{
  const job=path.join(path.dirname(props),'stills.json');
  fs.writeFileSync(job,JSON.stringify({entry:path.join(example,'src/studio-v3/index.tsx'),publicDir,props,threads:renderThreads(localConfig(root)),stills:{scene:scene.id,frames,out,scale}}));
  run(process.execPath,[path.join(root,'studio/v3-paint.mjs'),job],{cwd:example,timeout:15*60000,stdio:['ignore','inherit','pipe']});
 });
 return frames.map(f=>{const p=path.join(out,f+'.jpg');insist(fs.existsSync(p),'Missing still '+f);return p});
}
export function previewStills(root,plan,video,out,record){
 fs.mkdirSync(out,{recursive:true});const result=[];
 for(const s of plan.scenes){safeId(s.id);const b=s.beats[0],frame=s.from+b.from+Math.floor(b.duration/2),p=path.join(out,s.id+'.png');
  run('ffmpeg',['-v','error','-y','-ss',(frame/30).toFixed(6),'-i',video,'-frames:v','1','-threads','1',p]);insist(fs.existsSync(p),'Missing actual preview still');result.push(record(p,'Actual scene '+s.id))}
 return result;
}
