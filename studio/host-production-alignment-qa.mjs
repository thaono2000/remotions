// Diagnostic fixture through the production planner and compositor; no approval writes.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {assetIndex,planTimeline} from './core.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const run=(cmd,args,cwd=root)=>{const r=spawnSync(cmd,args,{cwd,stdio:'inherit'});assert.equal(r.status,0,r.error?.message||cmd+' failed');};
const registry=JSON.parse(fs.readFileSync(path.join(root,'asset-library/channel-characters/registry.json')));
const variants=JSON.parse(fs.readFileSync(path.join(root,'studio/projects/EP002/variants.json')));
const hosts=registry.assets.filter(a=>a.identity==='news-host');
for(const a of hosts){assert.equal(sha(path.join(root,a.path)),a.sha256);const v=variants.find(v=>v.pose===a.pose&&v.identity===a.identity);assert.ok(v);assert.deepEqual(v.alignment,a.alignment);assert.equal(v.sha256,a.sha256);}
const get=pose=>hosts.find(a=>a.pose===pose);
const idle=get('idle'), point=get('point'), explain=get('explain-open-hand');
assert.ok(idle&&point&&explain);
const output=path.join(root,'studio/projects/EP002/qa','host-production-'+new Date().toISOString().replace(/[:.]/g,'-'));
fs.mkdirSync(output,{recursive:true});
const work=fs.mkdtempSync(path.join(os.tmpdir(),'host-production-'));
try{
 const pub=path.join(work,'public');fs.mkdirSync(pub);
 for(const a of hosts){const dest=path.join(pub,a.path);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,a.path),dest);}
 const bgPath=path.join(pub,'qa-background.png');
 run('ffmpeg',['-v','error','-f','lavfi','-i','color=c=0xC9C5BC:s=1920x1080','-frames:v','1','-threads','1',bgPath]);
 const bg={id:'qa-background',path:'qa-background.png',sha256:sha(bgPath),status:'approved',category:'background',width:1920,height:1080};
 const actor=(base,next)=>({role:'host',asset:base.id,x:.5,ground:.9,height:.7,enterFrames:0,pose:{asset:next.id,atFrame:45}});
 const project={id:'EP002',schemaVersion:1,fps:30,size:[1920,1080]};
 const script={groups:[{id:'QA',en:'Silent placement diagnostic',vi:'Kiểm tra vị trí',direction:'Diagnostic only'}]};
 const storyboard={scenes:[{id:'HOST-ALIGNMENT',groups:[{id:'QA',beats:[{id:'B1',at:0,meaning:'Idle to Point',title:'IDLE → POINT',background:bg.id,actors:[actor(idle,point)]},{id:'B2',at:3,meaning:'Explain to Idle',title:'EXPLAIN → IDLE',background:bg.id,actors:[actor(explain,idle)]}]}]}]};
 // A measured-length fixture schedules six silent seconds; no voice is generated.
 const timeline=planTimeline(project,script,storyboard,{QA:{sampleRate:24000,samples:144000,path:'unused.wav'}},assetIndex({assets:[...hosts,bg]}));
 timeline.scenes[0].audio=[];
 const [a,b]=timeline.scenes[0].beats.map(b=>b.actors[0]);
 assert.equal(a.offsetX,0);assert.equal(a.pose.offsetX,39.75*.7*1080/point.height);
 assert.equal(b.offsetX,20.75*.7*1080/explain.height);assert.equal(b.pose.offsetX,0);
 assert.equal(timeline.duration,180);
 fs.writeFileSync(path.join(output,'production-timeline.json'),JSON.stringify({timeline},null,2));
 const video=path.join(output,'HOST_PRODUCTION_ALIGNMENT_540p.mp4');
 run(process.execPath,[path.join(root,'packages/example/node_modules/@remotion/cli/remotion-cli.js'),'render',path.join(root,'packages/example/src/studio-v1/index.tsx'),'STUDIO-HOST-ALIGNMENT',video,'--public-dir='+pub,'--props='+path.join(output,'production-timeline.json'),'--scale=0.5','--codec=h264','--muted','--concurrency=2'],path.join(root,'packages/example'));
 run('ffmpeg',['-v','error','-xerror','-i',video,'-f','null','-']);
 run('ffmpeg',['-v','error','-i',video,'-vf',"select='eq(n,22)+eq(n,67)+eq(n,112)+eq(n,157)',scale=960:540,tile=2x2",'-frames:v','1','-threads','1',path.join(output,'HOST_PRODUCTION_ALIGNMENT_frames.png')]);
 for(const a of hosts)assert.equal(sha(path.join(root,a.path)),a.sha256);
 fs.writeFileSync(path.join(output,'placement-check.json'),JSON.stringify({sequence:['idle','point','explain-open-hand','idle'],frames:[22,67,112,157],metadataMatches:true,artworkHashesUnchanged:true,productionActors:[a,b],approval:'READY_FOR_USER_REVIEW — not locked'},null,2));
 console.log('OUTPUT='+output);
}finally{fs.rmSync(work,{recursive:true,force:true});}
