import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {insist,safeId,validateScript,assetIndex,planTimeline} from './core.mjs';
import {withPublicMedia} from './public-media.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const STUDIO=path.join(ROOT,'studio');
const PROJECTS=path.join(STUDIO,'projects');
const EXAMPLE=path.join(ROOT,'packages/example');
const ENTRY=path.join(EXAMPLE,'src/studio-v1/index.tsx');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
function fileHash(p){
  const h=crypto.createHash('sha256'), fd=fs.openSync(p,'r'), buf=Buffer.alloc(1024*1024);
  try{let n;while((n=fs.readSync(fd,buf,0,buf.length,null))>0)h.update(buf.subarray(0,n));}finally{fs.closeSync(fd)}
  return h.digest('hex');
}
function write(p,o){fs.mkdirSync(path.dirname(p),{recursive:true});const tmp=p+'.tmp';fs.writeFileSync(tmp,JSON.stringify(o,null,2)+'\n');fs.renameSync(tmp,p)}
function inside(base,p){const r=path.relative(base,p);return r!==''&&!r.startsWith('..'+path.sep)&&r!=='..'&&!path.isAbsolute(r)}
function existing(rel,base=ROOT){
  insist(typeof rel==='string'&&rel&&!path.isAbsolute(rel)&&!rel.split(/[\\/]/).includes('..')&&!rel.includes('\\'),'Invalid relative path: '+rel);
  const p=path.resolve(base,rel);insist(inside(base,p),'Path escapes base: '+rel);
  const real=fs.realpathSync(p);insist(inside(fs.realpathSync(base),real)&&fs.statSync(real).isFile(),'Not a contained file: '+rel);return real;
}
const rel=p=>path.relative(ROOT,p).split(path.sep).join('/');
function run(cmd,args,cwd=ROOT,capture=false){
  const r=spawnSync(cmd,args,{cwd,stdio:capture?['ignore','pipe','pipe']:'inherit',encoding:'utf8',maxBuffer:16*1024*1024});
  insist(!r.error&&r.status===0,cmd+' failed: '+(r.error?.message||r.stderr||r.status));return r.stdout;
}
function probe(p){return JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',p],ROOT,true))}
function engineFingerprint(){
  return hash(['core.mjs','cli.mjs','public-media.mjs','voice.py','ryan.config.json','../packages/example/src/studio-v1/index.tsx'].map(p=>fileHash(path.resolve(STUDIO,p))));
}
function projectDir(id){safeId(id);const p=path.join(PROJECTS,id);insist(fs.existsSync(p)&&inside(fs.realpathSync(PROJECTS),fs.realpathSync(p)),'Unknown or escaped episode: '+id);return p}
function create(id,topic,period,pilot=false){
  safeId(id);insist(topic?.trim()&&period?.trim(),'Topic and period required');fs.mkdirSync(PROJECTS,{recursive:true});
  const p=path.join(PROJECTS,id);fs.mkdirSync(p);
  const registry=path.join(p,'registry.json');fs.copyFileSync(path.join(ROOT,'asset-library/asset-registry.json'),registry,fs.constants.COPYFILE_EXCL);
  fs.copyFileSync(path.join(STUDIO,'ryan.config.json'),path.join(p,'voice.config.json'),fs.constants.COPYFILE_EXCL);
  write(path.join(p,'project.json'),{schemaVersion:1,id,topic,period,fps:30,size:[1920,1080],registrySha256:fileHash(registry)});
  write(path.join(p,'script.json'),pilot?read(path.join(STUDIO,'templates/pilot-script.json')):{groups:[]});
  write(path.join(p,'storyboard.json'),pilot?read(path.join(STUDIO,'templates/pilot-storyboard.json')):{scenes:[]});
  write(path.join(p,'variants.json'),[]);write(path.join(p,'asset-requests.json'),[]);write(path.join(p,'approvals.json'),{});write(path.join(p,'pronunciation.json'),[]);write(path.join(p,'rights.json'),{modelEvidence:'',assetEvidence:'',musicAndSfx:'Not included in V1'});
  fs.writeFileSync(path.join(p,'research.md'),'# Research and source citations\n\nAdd factual sources, notes and any fictional dialogue disclaimer before review.\n');
  console.log('Created '+p+' (DRAFT; no approvals granted)');
}
function ctx(id){
  const p=projectDir(id), get=n=>read(path.join(p,n)), project=get('project.json');
  insist(project.id===id,'Project ID mismatch');
  insist(fileHash(path.join(p,'registry.json'))===project.registrySha256,'Pinned registry changed; do not mutate it');
  const registry=get('registry.json'),variants=get('variants.json');
  for(const a of variants){
    insist(a.status==='approved'&&a.provenance&&a.evidence&&a.license,'Variant missing approval, license or provenance: '+a.id);
    for(const proof of [a.provenance.board,a.provenance.report]){insist(proof&&fileHash(existing(proof.path))===proof.sha256,'Variant review evidence changed: '+a.id)}
    insist(a.path.startsWith(rel(p)+'/assets/'),'Variant must belong to this episode');
    const refs=registry.assets.concat(variants.filter(v=>v!==a)).filter(x=>x.identity===a.identity&&['locked','approved','approved-unused'].includes(x.status));
    if(a.category==='character-cutout'){insist(a.identity&&a.alpha,'Character must have identity and alpha');insist(refs.length?refs.every(x=>x.styleFamily===a.styleFamily):a.styleFamily==='R-illustrated','Variant family drift: '+a.id)}
  }
  return {p,get,project,registry,variants,index:assetIndex(registry,variants),script:get('script.json'),board:get('storyboard.json'),voice:get('voice.config.json'),approvals:get('approvals.json')};
}
function voiceInputs(c){
  const v=c.voice;
  insist(v.speaker==='ryan'&&v.language==='english'&&v.backend==='local-mlx'&&v.sampleRate===24000&&v.modelRepo==='mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-bf16'&&/^[a-f0-9]{40}$/.test(v.revision),'Ryan local voice config required');
  const pronunciation=c.get('pronunciation.json');insist(Array.isArray(pronunciation)&&pronunciation.every(p=>typeof p.term==='string'&&p.term.trim()&&typeof p.guide==='string'&&p.guide.trim()),'Pronunciation entries require term and guide');return hash({script:validateScript(c.script).map(g=>({id:g.id,en:g.en,direction:g.direction})),voice:v,pronunciation});
}
function measuredAudio(c){
  const m=c.get('audio/manifest.json');insist(m.inputFingerprint===voiceInputs(c),'Stale narration manifest');
  const out={};for(const g of validateScript(c.script)){
    const expected=rel(path.join(c.p,'audio',g.id+'.wav')),record=m.groups[g.id];
    insist(record&&record.path===expected,'Missing WAV: '+g.id);const wav=existing(record.path);
    insist(fileHash(wav)===record.sha256,'WAV hash changed: '+g.id);
    const info=probe(wav).streams;insist(info.length===1&&info[0].codec_name==='pcm_s16le'&&info[0].channels===1&&Number(info[0].sample_rate)===24000&&info[0].time_base==='1/24000','WAV must be mono PCM16 at 24kHz');
    const samples=Number(info[0].duration_ts);insist(Number.isSafeInteger(samples)&&samples>0&&samples===record.samples,'WAV sample count mismatch: '+g.id);
    out[g.id]={path:record.path,sampleRate:24000,samples,sha256:record.sha256};
  }return out;
}
function currentPlan(c){
  const plan=planTimeline(c.project,c.script,c.board,measuredAudio(c),c.index);
  for(const a of plan.assets)insist(fileHash(existing(a.path))===a.sha256,'Asset hash mismatch: '+a.id);
  return plan;
}
function loadPlan(c){const plan=currentPlan(c);insist(hash(c.get('timeline.json'))===hash(plan),'Timeline stale; run plan again');return plan}
function artifactRecord(c,stage,expected){
  const report=c.get('qa/'+stage+'.json');insist(report.input===expected&&Array.isArray(report.files)&&report.files.length,'Missing or stale stage artifacts: '+stage);
  for(const f of report.files){insist(f.path.startsWith(rel(c.p)+'/'),'Artifact outside project');insist(fileHash(existing(f.path))===f.sha256,'Artifact changed: '+f.path)}
  return report;
}
function stageFingerprint(c,stage){
  if(stage==='vi'){
    return hash({project:c.project,vi:validateScript(c.script,false).map(g=>[g.id,g.vi]),research:fileHash(path.join(c.p,'research.md'))});
  }
  if(stage==='en'){approved(c,'vi');return hash({vi:stageFingerprint(c,'vi'),voiceInput:voiceInputs(c)})}
  if(stage==='voice'){approved(c,'en');return hash({en:stageFingerprint(c,'en'),audio:measuredAudio(c),manifest:fileHash(path.join(c.p,'audio/manifest.json'))})}
  if(stage==='storyboard'){approved(c,'voice');return hash({voice:stageFingerprint(c,'voice'),plan:loadPlan(c),board:c.board,variants:c.variants,engine:engineFingerprint()})}
  const previous={stills:'storyboard',beats:'stills',preview:'beats',final:'preview'}[stage];insist(previous,'Unknown approval stage: '+stage);
  const input=approved(c,previous);const report=artifactRecord(c,stage,input);if(stage==='final'){const rights=c.get('rights.json');insist(typeof rights.modelEvidence==='string'&&rights.modelEvidence.trim()&&typeof rights.assetEvidence==='string'&&rights.assetEvidence.trim(),'Record model and artwork commercial-use rights evidence in rights.json before final approval');return hash({previous:input,report,rights})}return hash({previous:input,report});
}
function approved(c,stage){
  const f=stageFingerprint(c,stage);insist(c.approvals[stage]?.fingerprint===f&&c.approvals[stage]?.evidence,'Explicit current user approval required: '+stage);return f;
}
function requireUnlocked(c){insist(!fs.existsSync(path.join(c.p,'LOCK.json')),'Episode is LOCKED; create a new version instead')}
function approve(c,stage,evidence){
  requireUnlocked(c);insist(evidence?.trim().length>=8,'Record explicit user approval evidence (not an automatic PASS)');
  const fingerprint=stageFingerprint(c,stage);c.approvals[stage]={fingerprint,evidence,approvedAt:new Date().toISOString()};write(path.join(c.p,'approvals.json'),c.approvals);console.log('Recorded approval: '+stage);
}
function verifyMp4(p,frames,scale){
  const streams=probe(p).streams,video=streams.find(s=>s.codec_type==='video'),audio=streams.find(s=>s.codec_type==='audio');
  insist(video&&video.width===1920*scale&&video.height===1080*scale&&video.r_frame_rate==='30/1'&&Number(video.nb_frames)===frames,'Video dimensions/frame count mismatch: '+p);
  insist(audio&&Number.isFinite(Number(audio.duration))&&Math.abs(Number(audio.duration)-frames/30)<.15,'Missing or mismatched narration duration: '+p);run('ffmpeg',['-v','error','-xerror','-i',p,'-map','0:v:0','-map','0:a:0','-f','null','-']);
  return {frames,width:video.width,height:video.height,audioCodec:audio.codec_name,decode:'PASS',listening:'NOT VERIFIED',visualInspection:'NOT VERIFIED'};
}
function render(c,stage,sceneId=null){
  requireUnlocked(c);const previous={stills:'storyboard',beats:'stills',preview:'beats',final:'preview',scene:'storyboard'}[stage];
  const input=approved(c,previous),plan=loadPlan(c);const folder=path.join(c.p,'renders',stage);fs.mkdirSync(folder,{recursive:true});return withPublicMedia(ROOT,plan,Object.values(measuredAudio(c)),({publicDir,props})=>{
  const common=['--props='+props,'--public-dir='+publicDir,'--overwrite'];
  const files=[];function add(p,meta){files.push({path:rel(p),sha256:fileHash(p),...meta})}
  function remotion(args){run(process.env.STUDIO_BUNX||'bunx',['--no-install','remotion',...args],EXAMPLE)}
  function video(name,comp,frames,scale,range=null){const p=path.join(folder,name+'.mp4');remotion(['render',ENTRY,comp,p,...common,'--concurrency=4','--scale='+scale,'--codec=h264','--x264-preset='+(scale===1?'fast':'superfast'),'--crf='+(scale===1?18:28),...(range?['--frames='+range]:[])]);add(p,verifyMp4(p,frames,scale))}
  if(stage==='stills'){for(const s of plan.scenes){for(const b of s.beats){for(const frame of new Set([b.from,b.from+Math.floor(b.duration/2),b.from+b.duration-1])){const p=path.join(folder,s.id+'_'+b.id+'_'+frame+'.png');remotion(['still',ENTRY,'STUDIO-'+s.id,p,...common,'--frame='+frame]);add(p,{scene:s.id,beat:b.id,frame})}}}}
  else if(stage==='beats'){for(const s of plan.scenes)for(const b of s.beats)video(s.id+'_'+b.id,'STUDIO-'+s.id,b.duration,.5,b.from+'-'+(b.from+b.duration-1))}
  else if(stage==='scene'){const s=plan.scenes.find(x=>x.id===sceneId);insist(s,'Unknown scene');video(s.id,'STUDIO-'+s.id,s.duration,.5)}
  else if(stage==='preview'){video('episode_540p','STUDIO-FULL',plan.duration,.5)}
  else if(stage==='final'){video('episode_1080p','STUDIO-FULL',plan.duration,1)}
  write(path.join(c.p,'qa',stage+(stage==='scene'?'-'+sceneId:'')+'.json'),{stage,input,files,technical:'PASS',creative:'NOT VERIFIED',reviewRequired:true});console.log('Rendered '+stage+'; review actual output before approving.');
  });
}
function assets(c){
  const requested=[];for(const s of c.board.scenes??[])for(const g of s.groups??[])for(const b of g.beats??[])for(const id of [b.background,...(b.actors??[]).flatMap(a=>[a.asset,a.pose?.asset]),...(b.overlays??[]).map(x=>x.asset),...(b.props??[]).map(x=>x.asset)].filter(Boolean))requested.push(id);
  const rows=[...new Set(requested)].map(id=>{const a=c.index.get(id);if(!a)return {id,status:'MISSING'};try{return {id,status:a.status,hashOK:fileHash(existing(a.path))===a.sha256,style:a.styleFamily,identity:a.identity,path:a.path}}catch(e){return {id,status:a.status,error:e.message}}});
  const report={assets:rows,requests:c.get('asset-requests.json'),canonicalReference:c.registry.canonicalStyleReference,styleBible:'asset-library/canonical/STYLE_BIBLE.md'};
  if(!fs.existsSync(path.join(c.p,'LOCK.json')))write(path.join(c.p,'qa','asset-audit.json'),report);console.log(JSON.stringify(report,null,2));
}
function addVariant(c,metadata){
  requireUnlocked(c);const a=read(existing(metadata,c.p));safeId(a.id);insist(!c.index.has(a.id),'Asset ID already exists');insist(['character-cutout','background','scene-composite','prop','document','vehicle','map','map-overlay'].includes(a.category),'Unsupported category');
  const src=existing(a.file,c.p),board=existing(a.board,c.p),report=existing(a.report,c.p);
  insist(rel(src).startsWith(rel(c.p)+'/assets/'),'Store variant in episode assets/');
  insist(typeof a.evidence==='string'&&a.evidence.trim().length>=8&&typeof a.license==='string'&&a.license.trim()&&typeof a.source==='string'&&a.source.trim(),'Need explicit user approval, usage rights and source');
  const bytes=fs.readFileSync(src);insist(bytes.length>33&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),'Variant must be PNG');
  const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20),alpha=[4,6].includes(bytes[25]);
  insist(width>0&&height>0,'Invalid PNG dimensions');
  insist(['R-illustrated','M-meme-cutout','M-large-head','P-painterly-environment'].includes(a.styleFamily),'Unapproved style family');
  if(a.category==='character-cutout'){
    insist(a.identity&&a.pose&&alpha,'Character needs identity, pose and alpha channel');
    const matches=[...c.index.values()].filter(x=>x.identity===a.identity&&['approved','approved-unused','locked'].includes(x.status));
    insist(matches.length?matches.every(x=>x.styleFamily===a.styleFamily):a.styleFamily==='R-illustrated','Identity family drift');
    insist(typeof a.referenceId==='string'&&c.index.has(a.referenceId),'Reference asset ID required');
    const ref=c.index.get(a.referenceId);insist(matches.length?ref.identity===a.identity&&['approved','approved-unused','locked'].includes(ref.status):ref.path===c.registry.canonicalStyleReference,'Use approved identity reference or canonical artwork for new identity');
  }
  const variant={id:a.id,path:rel(src),width,height,alpha,sha256:fileHash(src),category:a.category,styleFamily:a.styleFamily,identity:a.identity??null,pose:a.pose??null,mapId:a.mapId??null,status:'approved',license:a.license,evidence:a.evidence,provenance:{source:a.source,referenceId:a.referenceId??null,board:{path:rel(board),sha256:fileHash(board)},report:{path:rel(report),sha256:fileHash(report)}}};
  c.variants.push(variant);write(path.join(c.p,'variants.json'),c.variants);console.log('Registered approved episode variant: '+a.id);
}
function review(c){
  requireUnlocked(c);const groups=validateScript(c.script,false);const lines=['# '+c.project.topic,'','DRAFT bilingual review; approval is separate.',''];
  for(const g of groups)lines.push('## '+g.id,'','VI: '+g.vi,'','EN: '+(g.en||'PENDING'),'','Direction: '+(g.direction||'PENDING'),'');
  const p=path.join(c.p,'script-review.md');fs.writeFileSync(p,lines.join('\n'));console.log('Wrote '+p);
}
function briefs(c){
  requireUnlocked(c);const items=c.get('asset-requests.json');insist(Array.isArray(items),'Asset requests must be an array');
  const seen=new Set();const result=items.map(a=>{
    safeId(a.id);insist(!seen.has(a.id)&&!c.index.has(a.id),'Duplicate or existing requested asset: '+a.id);seen.add(a.id);
    insist(typeof a.description==='string'&&a.description.trim(),'Describe missing artwork: '+a.id);
    insist(['character-cutout','background','scene-composite','prop','document','vehicle','map','map-overlay'].includes(a.category),'Unsupported request category');
    let reference=null;
    if(a.category==='character-cutout'){
      insist(a.identity&&a.pose&&a.referenceId,'Character request requires identity, pose, referenceId');
      const matches=[...c.index.values()].filter(x=>x.identity===a.identity&&['approved','approved-unused','locked'].includes(x.status));
      reference=c.index.get(a.referenceId);insist(reference,'Reference not found');
      insist(matches.length?matches.every(x=>x.styleFamily===a.styleFamily)&&reference.identity===a.identity&&['approved','approved-unused','locked'].includes(reference.status):a.styleFamily==='R-illustrated'&&reference.path===c.registry.canonicalStyleReference,'Identity/reference family mismatch');
    }
    return {...a,period:c.project.period,canonicalReference:c.registry.canonicalStyleReference,identityReference:reference?.path??null,styleBible:'asset-library/canonical/STYLE_BIBLE.md',required:'Use original reference pixels. Preserve identity and family. Render full-body with feet and transparent PNG for cutouts. New topic clothing/environment only. Side-by-side board, source/license and explicit user approval required before variant-add.'};
  });
  const out=path.join(c.p,'asset-briefs.json');write(out,{episode:c.project.id,status:'DRAFT_NOT_GENERATED',requests:result});console.log('Wrote '+out);
}

function status(c){const result={episode:c.project.id,locked:fs.existsSync(path.join(c.p,'LOCK.json')),stages:{}};for(const stage of ['vi','en','voice','storyboard','stills','beats','preview','final']){try{approved(c,stage);result.stages[stage]='USER_APPROVED'}catch(e){result.stages[stage]=e.message}}console.log(JSON.stringify(result,null,2))}
function openStudio(c){
  approved(c,'storyboard');const plan=loadPlan(c);
  return withPublicMedia(ROOT,plan,Object.values(measuredAudio(c)),({publicDir,props})=>run(process.env.STUDIO_BUNX||'bunx',['--no-install','remotion','studio',ENTRY,'--props='+props,'--public-dir='+publicDir],EXAMPLE));
}
function main(){
  const [cmd,id,...args]=process.argv.slice(2);
  if(!cmd||cmd==='help'){console.log('new ID "Topic" "Period" | pilot ID | status ID | assets ID | review ID | brief-assets ID | variant-add ID metadata.json | approve ID STAGE "user evidence" | voice ID | plan ID | stills ID | beats ID | open ID | scene ID SC01 | preview ID | final ID | lock ID | verify ID');return}
  if(cmd==='new'){create(id,args[0],args[1]);return}
  if(cmd==='pilot'){create(id,'Technical pilot: 1914 naval rivalry','1914',true);return}
  const c=ctx(id);
  if(cmd==='status')return status(c);
  if(cmd==='assets')return assets(c);
  if(cmd==='open')return openStudio(c);
  if(cmd==='verify'){const lock=c.get('LOCK.json');insist(lock.fingerprint===approved(c,'final'),'LOCK fingerprint changed');console.log('LOCK verified');return}
  requireUnlocked(c);
  if(cmd==='approve')return approve(c,args[0],args.slice(1).join(' '));
  if(cmd==='review')return review(c);
  if(cmd==='brief-assets')return briefs(c);
  if(cmd==='variant-add')return addVariant(c,args[0]);
  if(cmd==='voice'){approved(c,'en');run(process.env.STUDIO_PYTHON||'python3',[path.join(STUDIO,'voice.py'),c.p,voiceInputs(c)]);measuredAudio(c);console.log('Narration generated; listening QA required.');return}
  if(cmd==='plan'){approved(c,'voice');const plan=currentPlan(c);write(path.join(c.p,'timeline.json'),plan);console.log('Planned '+plan.scenes.length+' scene(s), '+plan.duration+' frames. Review storyboard and anchors.');return}
  if(['stills','beats','scene','preview','final'].includes(cmd))return render(c,cmd,args[0]);
  if(cmd==='lock'){const f=approved(c,'final');write(path.join(c.p,'LOCK.json'),{fingerprint:f,lockedAt:new Date().toISOString()});console.log('Episode LOCKED. Verify with verify command.');return}
  throw Error('Unknown command: '+cmd);
}
try{main()}catch(e){console.error('BLOCKED: '+e.message);process.exitCode=1}
