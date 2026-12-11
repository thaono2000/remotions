// Actual approved artwork motion smoke. No TTS, no image generation, no episode writes.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {assetIndex,insist,resolveAsset} from './core.mjs';
import {alphaAnchor,compileMotion} from './v3-motion.mjs';
import {run,read,digest,localConfig} from './factory-providers.mjs';
import {withPublicMedia} from './public-media.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),example=path.join(root,'packages/example'),entry=path.join(example,'src/studio-v3/index.tsx');
const registry=read(path.join(root,'asset-library/asset-registry.json')),index=assetIndex(registry),config=localConfig(root);
const approved=a=>['approved','locked','approved-unused'].includes(a.status)&&a.alpha&&a.identity==='news-host';
function pick(regex){
 const found=[...index.values()].filter(a=>approved(a)&&regex.test(a.pose??''));
 const byHash=new Map(found.map(a=>[a.sha256,a]));insist(byHash.size===1,'Need one exact approved Host pose '+regex+'; found '+found.map(a=>a.id).join(', '));return [...byHash.values()][0];
}
const idle=pick(/^idle$/i),surprise=pick(/surpris/i),talk=pick(/^talk/i),point=pick(/^point/i),explain=pick(/explain/i),skeptical=pick(/skeptic/i);
const bg=resolveAsset(index,'bg_london_dockyard',['background']);
const all=[idle,surprise,talk,point,explain,skeptical],override=config.poseAnchorFile?read(path.resolve(root,config.poseAnchorFile)):{};
const anchors={};
for(const a of all){const p=path.join(root,a.path);insist(digest(p)===a.sha256,'Host hash mismatch');const raw=run('ffmpeg',['-v','error','-xerror','-i',p,'-frames:v','1','-f','rawvideo','-pix_fmt','rgba','-'],{encoding:null,maxBuffer:80*1024*1024});const m=alphaAnchor(raw,a.width,a.height),o=override[a.id];if(o){insist(o.sha256===a.sha256,'Manual anchor hash mismatch');Object.assign(m,{anchorX:o.anchorX,anchorY:o.anchorY,visibleHeight:o.visibleHeight})}anchors[a.id]={...m,sha256:a.sha256}}
const sequences=[
 {start:idle,next:surprise,title:'WHAT—WHAT?!',template:'signature'},
 {start:surprise,next:talk,title:'THE QUESTION',template:'reaction'},
 {start:talk,next:point,title:'THE EVIDENCE',template:'data'},
 {start:point,next:explain,title:'THE EXPLANATION',template:'timeline'},
 {start:explain,next:skeptical,title:'CHECK THE CLAIM',template:'reaction'},
 {start:skeptical,next:idle,title:'BRAIN ROT: REDUCED',template:'reaction'}
];
const beats=[],groups=[],words={};
for(let i=0;i<sequences.length;i++){
 const s=sequences[i],gid='G'+(i+1),actor={role:'host',path:s.start.path,width:s.start.width,heightPx:s.start.height,x:.32,ground:.90,height:.58,enterFrames:0,flip:false,label:'',pose:null};
 beats.push({id:gid+'-B',from:i*90,duration:90,meaning:s.title,background:bg.path,title:s.title,camera:{scale:1,x:0,y:0},actors:[actor],props:[],overlays:[]});
 groups.push({id:gid,beats:[{at:0,actors:[{role:'host',asset:s.start.id}],motion:{template:s.template,actions:[{kind:'pose',role:'host',asset:s.next.id,phrase:'reaction',reason:'Test exact registered reaction pose'},{kind:'headline',phrase:'payoff',seconds:.3,reason:'Reveal the next semantic cue'},...(s.template==='data'?[{kind:'data-bars',heading:'TEST VALUES ONLY',unit:'Diagnostic units',items:[{label:'A',value:2,display:'2'},{label:'B',value:4,display:'4'}],sourceId:'FIXTURE',x:.58,y:.30,phrase:'reaction',seconds:.7,reason:'Test progressive data geometry'}]:s.template==='timeline'?[{kind:'timeline-steps',heading:'TEST EVENTS ONLY',items:[{label:'Step 1',detail:'Establish'},{label:'Step 2',detail:'Explain'}],sourceId:'FIXTURE',x:.58,y:.30,phrase:'reaction',seconds:.7,reason:'Test staged timeline reveal'}]:[])]}}]});
 // Explicit diagnostic timing fixture, NOT a fabricated real narration transcript.
 words[gid]=[{word:'reaction',start:.45},{word:'payoff',start:1.15}];
}
const base={schemaVersion:1,episode:'V3-MOTION-SMOKE',fps:30,width:1920,height:1080,duration:540,scenes:[{id:'V3SMOKE',from:0,duration:540,beats,audio:[]}],assets:[{id:bg.id,path:bg.path,sha256:bg.sha256}]};
const {timeline,report}=compileMotion(base,{scenes:[{id:'V3SMOKE',groups}]},words,index,anchors,['FIXTURE']);
const output=path.join(root,'studio/v3-smoke-output',new Date().toISOString().replace(/[:.]/g,'-'));fs.mkdirSync(output,{recursive:true});
const video=path.join(output,'HOST_MOTION_V3_540p.mp4');
withPublicMedia(root,timeline,[],({publicDir,props})=>run(process.env.STUDIO_BUNX||'bunx',['--no-install','remotion','render',entry,'STUDIO-V3SMOKE',video,'--public-dir='+publicDir,'--props='+props,'--scale=0.5','--codec=h264','--muted','--concurrency=2','--overwrite'],{cwd:example,timeout:3600000}));
const streams=JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',video])).streams,v=streams.find(x=>x.codec_type==='video');
insist(v?.width===960&&v.height===540&&v.r_frame_rate==='30/1'&&Number(v.nb_frames)===540&&!streams.some(s=>s.codec_type==='audio'),'V3 smoke video metadata failed');
run('ffmpeg',['-v','error','-xerror','-i',video,'-f','null','-']);
const sheet=path.join(output,'contact-sheet.png');run('ffmpeg',['-v','error','-i',video,'-vf','fps=1/1.5,scale=320:180,tile=4x3','-frames:v','1','-threads','1',sheet]);
fs.writeFileSync(path.join(output,'qa.json'),JSON.stringify({technical:'PASS metadata and decode',visualReview:'NOT VERIFIED — watch actual MP4 against WWI reference',audio:'OUT OF SCOPE; fixture timing, not narration',motion:report,sourceHashes:all.map(a=>({id:a.id,sha256:a.sha256})),video:{path:video,sha256:digest(video)},sheet:{path:sheet,sha256:digest(sheet)}},null,2)+'\n');console.log('Review actual V3 motion: '+video);
