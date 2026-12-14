import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {localConfig,codexReady,run,read,replaceTokens} from './factory-providers.mjs';
import {insist} from './core.mjs';

export function validateImageWorkflows(root,c,workflows=[c.cutoutWorkflow,c.backgroundWorkflow]){
  insist(c.localImageWorkflowAudited===true&&typeof c.imageLicenseEvidence==='string'&&c.imageLicenseEvidence.trim(),'Audited local model workflows and rights required');
  for(const p of new Set(workflows)){
   insist(typeof p==='string'&&p,'Missing workflow path');const w=read(path.resolve(root,p)),seen=new Set();
   insist(Object.values(w).every(n=>n&&typeof n.class_type==='string'&&n.inputs&&!/api|cloud|remote/i.test(n.class_type)),'Local API-format workflow required');
   replaceTokens(w,{__PROMPT__:'test',__REFERENCE__:'reference.png',__PREFIX__:'test',__SEED__:1},seen);
   insist(seen.size===4,'Workflow missing reference/prompt/seed/output placeholders');
  }
}
export async function checkImageService(c){
  const u=new URL(c.comfyUrl||'http://127.0.0.1:8188');insist(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)&&u.pathname==='/'&&!u.username&&!u.password&&!u.search&&!u.hash,'Loopback ComfyUI only');
  const r=await fetch(u.origin+'/system_stats',{redirect:'error',signal:AbortSignal.timeout(10000)});insist(r.ok,'ComfyUI HTTP '+r.status);
}

export async function doctor(root,c=localConfig(root),{image=true}={}){
 const results=[];
 async function check(name,fn){try{await fn();results.push({name,ok:true})}catch(e){results.push({name,ok:false,error:e.message})}}
 const studio=path.join(root,'studio');
 await check('Codex ChatGPT login and included allowance confirmation',()=>codexReady(c));
 await check('FFmpeg and FFprobe',()=>{run('ffmpeg',['-version'],{timeout:10000});run('ffprobe',['-version'],{timeout:10000})});
 await check('Bun / Remotion',()=>run(process.env.STUDIO_BUNX||'bunx',['--no-install','remotion','--version'],{cwd:path.join(root,'packages/example'),timeout:30000}));
 await check('Ryan MLX dependencies and exact checkpoint',()=>run(c.pythonPath||process.env.STUDIO_PYTHON||'python3',['-c',[
 'import json,os,sys',
 'from pathlib import Path',
 'import numpy,mlx,mlx_audio',
 'v=json.loads(Path(sys.argv[1]).read_text())',
 'hub=Path(os.environ.get("HF_HUB_CACHE",str(Path(os.environ.get("HF_HOME",str(Path.home()/".cache/huggingface")))/"hub")))',
 'p=Path(os.environ.get("RYAN_MODEL_PATH",str(hub/("models--"+v["modelRepo"].replace("/","--"))/"snapshots"/v["revision"]))).expanduser()',
 'assert p.is_dir() and p.name==v["revision"],"Pinned Ryan checkpoint missing"'
 ].join('\n'),path.join(studio,'ryan.config.json')],{timeout:30000}));
 await check('Local Whisper checkpoint and module',()=>{insist(typeof c.whisperModelPath==='string'&&c.whisperModelPath&&fs.statSync(path.resolve(root,c.whisperModelPath)).isFile(),'Local Whisper checkpoint required');run(c.whisperPythonPath||c.pythonPath||process.env.STUDIO_PYTHON||'python3',['-c','import whisper'],{timeout:30000})});
 await check('Model and existing artwork rights',()=>insist(typeof c.modelLicenseEvidence==='string'&&c.modelLicenseEvidence.trim()&&typeof c.existingArtworkLicenseEvidence==='string'&&c.existingArtworkLicenseEvidence.trim(),'Record actual rights evidence'));
 if(image)await check('Local reference-image workflows and ComfyUI availability',async()=>{
  validateImageWorkflows(root,c);
  await checkImageService(c);
 });
 return {ready:results.every(x=>x.ok),checks:results,note:'Dependency and configuration preflight only; no model inference, quota balance, creative QA or E2E render tested.'};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');const report=await doctor(root);console.log(JSON.stringify(report,null,2));if(!report.ready)process.exitCode=1;
}
