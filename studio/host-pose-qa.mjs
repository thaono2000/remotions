// Diagnostic only: actual Studio renderer, never changes artwork or approvals.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const ROOT=fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'));
const EXAMPLE=path.join(ROOT,'packages/example');
const ENTRY=path.join(EXAMPLE,'src/studio-v1/index.tsx');
const roles=['idle','surprised','talk','point','explain','skeptical'];
const sequence=[...roles,'idle'];
const check=(x,m)=>{if(!x)throw Error(m)};
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const rel=p=>path.relative(ROOT,p);
function contained(p){
 const real=fs.realpathSync(p),r=rel(real);
 check(r&&r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r),'File outside workspace: '+p);
 return real;
}
function command(cmd,args,cwd=ROOT,binary=false){
 const result=spawnSync(cmd,args,{cwd,encoding:binary?null:'utf8',maxBuffer:128*1024*1024,stdio:['ignore','pipe','pipe']});
 check(!result.error&&result.status===0,cmd+' failed: '+(result.error?.message||String(result.stderr).slice(-4000)||result.status));
 return result.stdout;
}
function remotion(args){
 const result=spawnSync(process.env.STUDIO_BUNX||'bunx',['--no-install','remotion',...args],{cwd:EXAMPLE,stdio:'inherit'});
 check(!result.error&&result.status===0,'Remotion failed: '+(result.error?.message||result.status));
}
function walk(dir,depth=0){
 if(!fs.existsSync(dir)||depth>8)return [];
 const out=[];
 for(const e of fs.readdirSync(dir,{withFileTypes:true})){
  if(e.name.startsWith('.')||e.name==='node_modules')continue;
  const p=path.join(dir,e.name);
  if(e.isDirectory())out.push(...walk(p,depth+1));
  else if(e.isFile()&&/\.png$/i.test(e.name))out.push(contained(p));
 }return out;
}
export function classify(name){
 const n=path.basename(name,'.png').toLowerCase().replace(/[_ ]/g,'-');
 if(!n.includes('host')||/board|comparison|reference-sheet|contact-sheet|sprite-sheet|rejected|thumbnail|preview|mask|shadow/.test(n))return null;
 const tokens=n.split('-');
 const hits=roles.filter(r=>tokens.includes(r)||(r==='explain'&&n.includes('open-hand')));
 return hits.length===1?hits[0]:null;
}
function findApprovedIdle(){
 const candidates=[path.join(ROOT,'asset-library/asset-registry.json')];
 // Local channel registry layout may differ from the remote baseline.
 function jsons(dir,depth=0){
  if(!fs.existsSync(dir)||depth>4)return [];
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()&&!e.name.startsWith('.')?jsons(path.join(dir,e.name),depth+1):e.isFile()&&/registry.*\.json$/i.test(e.name)?[path.join(dir,e.name)]:[]);
 }
 candidates.push(...jsons(path.join(ROOT,'asset-library')), ...jsons(path.join(ROOT,'studio')));
 const found=new Set();
 for(const p of new Set(candidates)){
  try{const data=read(p);for(const a of (Array.isArray(data)?data:data.assets??[])){
    if(a.id!=='channel_news_host_idle_v2'||!['approved','locked'].includes(a.status)||typeof a.path!=='string')continue;
    const actual=contained(path.resolve(ROOT,a.path));
    if(sha(actual)===a.sha256)found.add(actual);
  }}catch{}
 }
 check(found.size<=1,'Conflicting approved idle files');
 return [...found][0];
}
function resolvePoses(episode,manifest){
 if(manifest){
  const obj=read(contained(path.resolve(ROOT,manifest)));check(obj&&typeof obj==='object','Invalid manifest');
  return Object.fromEntries(roles.map(r=>{check(typeof obj[r]==='string','Manifest missing '+r);return [r,contained(path.resolve(ROOT,obj[r]))]}));
 }
 const dirs=[path.join(episode,'review'),path.join(episode,'assets'),path.join(ROOT,'asset-library'),path.join(ROOT,'assets')];
 const files=[...new Set(dirs.flatMap(d=>walk(d)))],anchor=findApprovedIdle();
 const result={};
 for(const r of roles){
  if(r==='idle'&&anchor){result[r]=anchor;continue}
  let matches=files.filter(p=>classify(p)===r);
  // Same exact bytes at multiple paths are one candidate, not ambiguity.
  const unique=new Map();for(const p of matches)unique.set(sha(p),p);matches=[...unique.values()];
  check(matches.length===1,'Expected one exact '+r+' PNG, found '+matches.length+': '+matches.map(rel).join(', ')+'\nUse explicit manifest to select the reviewed files. No guessing.');
  result[r]=matches[0];
 }
 return result;
}
function inspectPng(p){
 check(/\.png$/i.test(p),'Not PNG: '+p);
 const bytes=fs.readFileSync(p);
 check(bytes.length>33&&bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a','Invalid PNG: '+p);
 const w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20);
 check(w>0&&h>0&&w*h<=20_000_000,'Unsupported image dimensions');
 const rgba=command('ffmpeg',['-v','error','-xerror','-i',p,'-frames:v','1','-f','rawvideo','-pix_fmt','rgba','-'],ROOT,true);
 check(rgba.length===w*h*4,'Decoded PNG dimensions mismatch');
 let left=w,top=h,right=-1,bottom=-1,transparent=0,opaque=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const a=rgba[(y*w+x)*4+3];if(a===0)transparent++;if(a===255)opaque++;
  if(a>=128){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y)}
 }
 check(transparent>0&&opaque>0&&right>left&&bottom>top,'No usable transparent character cutout: '+p);
 const visibleH=bottom-top+1, visibleW=right-left+1;
 // Foot-band midpoint is a diagnostic heuristic, NOT an anatomical landmark.
 let fl=w,fr=-1;
 for(let y=Math.max(top,bottom-Math.ceil(visibleH*.075));y<=bottom;y++)for(let x=left;x<=right;x++)if(rgba[(y*w+x)*4+3]>=128){fl=Math.min(fl,x);fr=Math.max(fr,x)}
 const scale=756/h; // actual Studio actor height .70 * 1080, uses canvas height not alpha bounds.
 return {path:rel(p),sha256:sha(p),width:w,height:h,transparentPixels:transparent,opaquePixels:opaque,bounds:{left,top,right,bottom,visibleW,visibleH},clippingRisk:left===0||top===0||right===w-1||bottom===h-1,estimatedDisplay:{visibleHeight:visibleH*scale,footOffsetX:((fl+fr)/2-w/2)*scale,footOffsetY:(h-1-bottom)*scale}};
}
function main(){
 const [id='EP002',manifest]=process.argv.slice(2);check(/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(id),'Invalid episode ID');
 const episode=contained(path.join(ROOT,'studio/projects',id));check(fs.existsSync(path.join(episode,'project.json')),'Episode missing');
 const sources=resolvePoses(episode,manifest),items=Object.fromEntries(roles.map(r=>[r,inspectPng(sources[r])]));
 check(new Set(roles.map(r=>items[r].sha256)).size===6,'Duplicate pose pixels/files');
 const idle=items.idle.estimatedDisplay;
 const diagnostics=roles.map(r=>{const d=items[r].estimatedDisplay;return {pose:r,heightDifferencePercent:100*(d.visibleHeight/idle.visibleHeight-1),footMidpointDeltaPx:d.footOffsetX-idle.footOffsetX,groundDeltaPx:d.footOffsetY-idle.footOffsetY,clippingRisk:items[r].clippingRisk}});
 const work=fs.mkdtempSync(path.join(os.tmpdir(),'host-pose-qa-'));
 // Each run has its own directory; no existing review evidence overwritten.
 const output=path.join(episode,'qa','host-pose-'+new Date().toISOString().replace(/[:.]/g,'-'));
 fs.mkdirSync(output,{recursive:true});
 try{
  const publicDir=path.join(work,'public');fs.mkdirSync(publicDir);
  for(const r of roles){const p=path.join(publicDir,r+'.png');fs.copyFileSync(sources[r],p);check(sha(p)===items[r].sha256,'Media changed while staging: '+r)}
  command('ffmpeg',['-v','error','-f','lavfi','-i','color=c=0xC9C5BC:s=1920x1080','-frames:v','1','-threads','1',path.join(publicDir,'qa-background.png')]);
  const beats=sequence.map((r,i)=>({id:'B'+i,from:i*30,duration:30,meaning:'QA '+r,background:'qa-background.png',title:'HOST POSE QA — '+r.toUpperCase(),camera:{scale:1,x:0,y:0},actors:[{role:'host',path:r+'.png',width:items[r].width,heightPx:items[r].height,x:.5,ground:.90,height:.70,enterFrames:0,flip:false,label:'',pose:null}],overlays:[],props:[]}));
  const timeline={fps:30,width:1920,height:1080,duration:210,scenes:[{id:'HOST-QA',from:0,duration:210,beats,audio:[]}]};
  const props=path.join(work,'props.json');fs.writeFileSync(props,JSON.stringify({timeline}));
  const video=path.join(output,'HOST_POSE_QA_540p.mp4');
  remotion(['render',ENTRY,'STUDIO-HOST-QA',video,'--public-dir='+publicDir,'--props='+props,'--scale=0.5','--codec=h264','--muted','--concurrency=2','--overwrite']);
  const streams=JSON.parse(command('ffprobe',['-v','error','-show_streams','-of','json',video])).streams;
  const v=streams.find(s=>s.codec_type==='video');
  check(v?.width===960&&v.height===540&&v.r_frame_rate==='30/1'&&Number(v.nb_frames)===210&&!streams.some(s=>s.codec_type==='audio'),'Unexpected render format');
  command('ffmpeg',['-v','error','-xerror','-i',video,'-f','null','-']);
  // Extract evidence from the actual rendered MP4, not a separately constructed still.
  const board=path.join(output,'HOST_POSE_QA_frames.png');
  command('ffmpeg',['-v','error','-i',video,'-vf','fps=1:start_time=0,scale=480:270,tile=4x2','-frames:v','1','-threads','1',board]);
  const flags=diagnostics.filter(d=>d.clippingRisk||Math.abs(d.heightDifferencePercent)>2||Math.abs(d.footMidpointDeltaPx)>12||Math.abs(d.groundDeltaPx)>8);
  const report={episode:id,scope:'diagnostic only; no asset/approval writes',renderer:rel(ENTRY),technical:'PASS — decode and format',alignment:flags.length?'REVIEW FLAGS':'NO HEURISTIC FLAGS — human review still required',visualReview:'NOT VERIFIED',approval:'UNCHANGED',items,diagnostics,flags,thresholds:{heightPercent:2,footMidpointPx1080p:12,groundPx1080p:8},video:{path:rel(video),sha256:sha(video),frames:210},board:{path:rel(board),sha256:sha(board)}};
  fs.writeFileSync(path.join(output,'qa.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));console.log('Review actual video: '+video);
 }catch(e){fs.writeFileSync(path.join(output,'FAILED.txt'),e.message+'\n');throw e}
 finally{fs.rmSync(work,{recursive:true,force:true})}
}
try{main()}catch(e){console.error('BLOCKED: '+e.message);process.exitCode=1}
