import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {pictureRuns} from '../packages/example/src/studio-v3/motion.mjs';
import {saveScene} from './v3-render.mjs';

// Paints all scenes that are not in the cache yet, started by renderScenes with
// one JSON job file. The page is bundled once and the browser opened once. Only
// frames that differ from the one before are drawn; the encoder receives each
// drawing as often as it stays on screen, so the video has every frame.
// Drawing and encoding share one processor. "veryfast" takes a third of the work
// of "medium", the default, and CRF 16 instead of 18 keeps the measured quality.
const encoder=out=>['-v','error','-r','30','-f','image2pipe','-s','1920x1080','-vcodec','mjpeg','-i','-',
 '-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-video_track_timescale','90000','-chroma_sample_location','center','-an','-y',out];

// Browser tabs finish out of order; the encoder needs the drawings in order.
export function inOrder(runs,write){
 const ready=new Map();let next=0,queue=Promise.resolve();
 return {
  add(frame,picture){
   ready.set(frame,picture);
   return queue=queue.then(async()=>{
    while(next<runs.length&&ready.has(runs[next].frame)){
     const {frame:f,repeat}=runs[next++],p=ready.get(f);ready.delete(f);
     for(let i=0;i<repeat;i++)await write(p);
    }
   });
  },
  async end(){await queue;if(next!==runs.length)throw Error('Missing drawing for frame '+runs[next].frame)}
 };
}
async function paint(renderer,shared,scene,out,threads){
 const runs=pictureRuns(scene),composition=await renderer.selectComposition({...shared,id:'STUDIO-'+scene.id});
 const ffmpeg=spawn('ffmpeg',encoder(out),{stdio:['pipe','inherit','pipe']});let problem='';
 ffmpeg.stderr.on('data',d=>{problem=(problem+d).slice(-2000)});
 const closed=new Promise((ok,no)=>{ffmpeg.on('error',no);ffmpeg.on('close',code=>code===0?ok():no(Error('Encoder failed for '+scene.id+': '+(problem||code))))});
 closed.catch(()=>{});ffmpeg.stdin.on('error',()=>{});
 const order=inOrder(runs,async picture=>{if(!ffmpeg.stdin.write(picture))await Promise.race([new Promise(r=>ffmpeg.stdin.once('drain',r)),closed])});
 try{
  await renderer.renderFrames({...shared,composition,frames:runs.map(r=>r.frame),imageFormat:'jpeg',concurrency:threads,muted:true,outputDir:null,
   onStart:()=>{},onFrameUpdate:()=>{},onFrameBuffer:(picture,frame)=>order.add(frame,picture)});
  await order.end();ffmpeg.stdin.end();await closed;
 }catch(e){ffmpeg.kill();throw e}
 return runs.length;
}
export async function openPainter(entry,publicDir,outDir){
 const need=createRequire(path.resolve(path.dirname(entry),'../../package.json'));
 const {bundle}=need('@remotion/bundler'),renderer=need('@remotion/renderer');
 const serveUrl=await bundle({entryPoint:entry,publicDir,outDir,onProgress:()=>{}});
 const browser=await renderer.openBrowser('chrome',{chromiumOptions:{gl:'angle'}});
 return {renderer,serveUrl,browser};
}
export async function paintBatch({renderer,serveUrl,browser},inputProps,{cache,threads,scenes,stills}){
  if(stills){
   const shared={serveUrl,inputProps,puppeteerInstance:browser},composition=await renderer.selectComposition({...shared,id:'STUDIO-'+stills.scene}),frames=[...new Set(stills.frames)].sort((a,b)=>a-b);
   await renderer.renderFrames({...shared,composition,frames,imageFormat:'jpeg',jpegQuality:82,scale:stills.scale,concurrency:threads,muted:true,outputDir:null,
    onStart:()=>{},onFrameUpdate:()=>{},onFrameBuffer:(picture,frame)=>fs.writeFileSync(path.join(stills.out,frame+'.jpg'),picture)});
  }
  for(const {id,key} of scenes??[]){
   const scene=inputProps.timeline.scenes.find(s=>s.id===id),temp=path.join(cache,key+'.part.mp4');
   console.log('Rendering scene '+id);
   try{
    const drawn=await paint(renderer,{serveUrl,inputProps,puppeteerInstance:browser},scene,temp,threads);
    saveScene(cache,key,temp,scene.duration);
    console.log('Finished scene '+id+': drew '+drawn+' of '+scene.duration+' frames');
   }finally{fs.rmSync(temp,{force:true})}
  }
}
async function main(job){
 const settings=JSON.parse(fs.readFileSync(job,'utf8'));
 const session=await openPainter(settings.entry,settings.publicDir,path.join(path.dirname(job),'bundle'));
 try{await paintBatch(session,JSON.parse(fs.readFileSync(settings.props,'utf8')),settings)}
 finally{await session.browser.close({silent:true})}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{await main(process.argv[2]);process.exit(0)}catch(e){console.error(e.stack||String(e));process.exit(1)}
}
