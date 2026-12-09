import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {insist} from './core.mjs';
import {withPublicMedia,fileDigest} from './public-media.mjs';
import {smokeTimeline} from './smoke-timeline.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const example=path.join(root,'packages/example');
const entry=path.join(example,'src/studio-v1/index.tsx');
const output=path.join(root,'studio','smoke-output');
function run(cmd,args,cwd=example,capture=false){
  const r=spawnSync(cmd,args,{cwd,stdio:capture?['ignore','pipe','pipe']:'inherit',encoding:'utf8',maxBuffer:16*1024*1024});
  insist(!r.error&&r.status===0,cmd+' failed: '+(r.error?.message||r.stderr||r.status));return r.stdout;
}
function remotion(args){run(process.env.STUDIO_BUNX||'bunx',['--no-install','remotion',...args])}
function probe(file){return JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',file],example,true)).streams}
function decode(file){run('ffmpeg',['-v','error','-xerror','-i',file,'-map','0:v:0','-f','null','-'])}
function main(){
  const mode=process.argv[2]??'open';
  insist(['open','check'].includes(mode),'Usage: node studio/smoke.mjs open|check');
  const registry=JSON.parse(fs.readFileSync(path.join(root,'asset-library/asset-registry.json'),'utf8'));
  const timeline=smokeTimeline(registry);
  withPublicMedia(root,timeline,[],({publicDir,props,records})=>{
    const common=['--public-dir='+publicDir,'--props='+props];
    for(const item of records)decode(path.join(publicDir,item.path));
    if(mode==='open'){
      console.log('Select STUDIO-SMOKE. Both actors visible at frame 0; pose changes at frames 30 and 60. Close Studio to clean temporary public media.');
      remotion(['studio',entry,...common]);
      return;
    }
    fs.mkdirSync(output,{recursive:true});
    const reportFile=path.join(output,'qa.json');fs.rmSync(reportFile,{force:true});
    const files=[];
    for(const frame of [0,30,60,89]){
      const file=path.join(output,'frame_'+frame+'.png');
      remotion(['still',entry,'STUDIO-SMOKE',file,...common,'--frame='+frame,'--overwrite']);
      const v=probe(file).find(s=>s.codec_type==='video');
      insist(v&&v.width===1920&&v.height===1080,'Invalid rendered still: '+file);decode(file);
      files.push({file:path.basename(file),sha256:fileDigest(file),frame});
    }
    const video=path.join(output,'STUDIO-SMOKE_540p.mp4');
    remotion(['render',entry,'STUDIO-SMOKE',video,...common,'--scale=0.5','--codec=h264','--x264-preset=superfast','--crf=28','--concurrency=2','--muted','--overwrite']);
    const streams=probe(video),v=streams.find(s=>s.codec_type==='video');
    insist(v&&v.width===960&&v.height===540&&v.r_frame_rate==='30/1'&&Number(v.nb_frames)===90,'Invalid smoke MP4 dimensions or timing');
    insist(!streams.some(s=>s.codec_type==='audio'),'Expected visual-only smoke test');decode(video);
    files.push({file:path.basename(video),sha256:fileDigest(video),frames:90});
    fs.writeFileSync(reportFile,JSON.stringify({technical:'PASS',visualReview:'NOT VERIFIED — inspect actual stills and MP4',audio:'OUT OF SCOPE',assets:records,files},null,2)+'\n');
    console.log('Technical smoke output: '+output+'; actual visual review still required.');
  });
}
try{main()}catch(e){console.error('BLOCKED: '+e.message);process.exitCode=1}
