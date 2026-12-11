import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {insist} from './core.mjs';
import {fileDigest} from './public-media.mjs';
export function run(cmd,args,options={}){
 const r=spawnSync(cmd,args,{encoding:'utf8',maxBuffer:64*1024*1024,timeout:options.timeout??3600000,...options});
 insist(!r.error&&r.status===0,cmd+' failed: '+(r.error?.message||String(r.stderr??'').slice(-2500)||r.status));return r.stdout;
}
export const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
export const digest=fileDigest;
export function localConfig(root){const p=path.join(root,'studio/factory.local.json');return fs.existsSync(p)?read(p):{}}
function agentEnv(){const env={...process.env};for(const k of Object.keys(env))if(/(?:API[_-]?KEY|ACCESS[_-]?TOKEN|CODEX_API_KEY)/i.test(k))delete env[k];return env}
export function codexReady(c){
 insist(c.includedCodexQuota===true,'One-time setup: confirm existing ChatGPT Codex allowance, no paid credits, in factory.local.json');
 const cmd=c.codexPath||'codex',env=agentEnv();
 const status=run(cmd,['login','status'],{env,timeout:15000});
 // CLI may print to stderr; require positive OAuth identification from both streams.
 return cmd;
}
export function agent(prompt,c,trace,{requireSearch=true}={}){
 const env=agentEnv(),cmd=c.codexPath||'codex';
 insist(c.includedCodexQuota===true,'Confirm included Codex allowance; no paid fallback');
 const login=spawnSync(cmd,['login','status'],{env,encoding:'utf8',timeout:15000});
 insist(login.status===0&&/logged in using chatgpt/i.test((login.stdout??'')+' '+(login.stderr??'')),'Codex must use existing ChatGPT login, not API key');
 const work=fs.mkdtempSync(path.join(os.tmpdir(),'rs-factory-agent-'));
 try{
 const out=path.join(work,'answer.json');
 const r=spawnSync(cmd,['-c','web_search="'+(requireSearch?'live':'disabled')+'"','-c','model_provider="openai"','-a','never','exec','--skip-git-repo-check','--sandbox','read-only','--json','--output-last-message',out,'-'],{cwd:work,env,input:prompt,encoding:'utf8',timeout:900000,maxBuffer:64*1024*1024});
 const events=(r.stdout??'').split('\n').flatMap(line=>{try{return [JSON.parse(line)]}catch{return []}});
 const searches=events.filter(e=>e.type==='item.completed'&&e.item?.type==='web_search').map(e=>({query:e.item.query??'',action:e.item.action??null}));
 fs.writeFileSync(trace,JSON.stringify({exit:r.status,searches,sourceResults:'Codex CLI trace exposes search actions, not independent verification of result URLs'},null,2));
 insist(!r.error&&r.status===0&&fs.existsSync(out),'Codex failed or quota exhausted. No paid fallback. '+(r.error?.message||String(r.stderr??'').slice(-1800)));
 if(requireSearch)insist(searches.length>0,'No actual web search events recorded');
 return JSON.parse(fs.readFileSync(out,'utf8').trim().replace(/^```(?:json)?\s*|\s*```$/g,''));
 }finally{fs.rmSync(work,{recursive:true,force:true})}
}
export function replaceTokens(obj,values,seen=new Set()){
 if(Array.isArray(obj))return obj.map(x=>replaceTokens(x,values,seen));
 if(obj&&typeof obj==='object')return Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,replaceTokens(v,values,seen)]));
 if(typeof obj==='string'&&Object.hasOwn(values,obj)){seen.add(obj);return values[obj]}return obj;
}
function origin(c){const u=new URL(c.comfyUrl||'http://127.0.0.1:8188');insist(u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname)&&u.pathname==='/'&&!u.username&&!u.password&&!u.search&&!u.hash,'ComfyUI must be loopback HTTP');return u.origin}
async function http(c,endpoint,opts={}){const r=await fetch(origin(c)+endpoint,{...opts,redirect:'error',signal:AbortSignal.timeout(30000)});insist(r.ok,'ComfyUI HTTP '+r.status+' '+endpoint.split('?')[0]);return r}
export async function generateImage(c,root,a,reference,dest){
 insist(c.localImageWorkflowAudited===true&&typeof c.imageLicenseEvidence==='string'&&c.imageLicenseEvidence.trim(),'Configure audited local-only ComfyUI workflow and model rights once; no paid image fallback');
 const filename=a.category==='background'?c.backgroundWorkflow:c.cutoutWorkflow;insist(typeof filename==='string'&&filename,'Missing local ComfyUI workflow for '+a.category);
 const template=read(path.resolve(root,filename));
 insist(Object.values(template).every(n=>n&&typeof n.class_type==='string'&&n.inputs&& !/api|cloud|remote/i.test(n.class_type)),'Workflow must be API-format local nodes only (operator audit also required)');
 const form=new FormData();form.append('image',new Blob([fs.readFileSync(reference)],{type:'image/png'}),'rs-ref-'+crypto.randomUUID()+'.png');form.append('type','input');
 const upload=await (await http(c,'/upload/image',{method:'POST',body:form})).json();
 insist(upload.type==='input'&&typeof upload.name==='string','Invalid reference upload');
 const seen=new Set(),seed=crypto.randomInt(1,2147483647);
 const values={__PROMPT__:a.prompt+' Preserve actual reference visual language. '+(a.category==='background'?'Original layered-looking environment, no characters or fake text.':'Full visible object, transparent PNG, no checkerboard baked into image.'),__REFERENCE__:[upload.subfolder,upload.name].filter(Boolean).join('/'),__SEED__:seed,__PREFIX__:'rs-factory-'+crypto.randomUUID()};
 const workflow=replaceTokens(template,values,seen);
 insist(['__PROMPT__','__REFERENCE__','__SEED__','__PREFIX__'].every(k=>seen.has(k)),'Workflow requires all four exact placeholders');
 const queued=await (await http(c,'/prompt',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:workflow})})).json();
 insist(typeof queued.prompt_id==='string'&&/^[a-zA-Z0-9_-]+$/.test(queued.prompt_id)&&!Object.keys(queued.node_errors??{}).length,'ComfyUI queue rejected');
 for(let i=0;i<600;i++){const history=await (await http(c,'/history/'+queued.prompt_id)).json(),h=history[queued.prompt_id];if(h){insist(h.status?.status_str!=='error','ComfyUI workflow failed');const images=Object.values(h.outputs??{}).flatMap(x=>x.images??[]).filter(x=>x.type==='output');insist(images.length===1,'Workflow must save exactly one output image');const x=images[0],q=new URLSearchParams({filename:x.filename,subfolder:x.subfolder??'',type:'output'});const bytes=Buffer.from(await (await http(c,'/view?'+q)).arrayBuffer());insist(bytes.length<=50*1024*1024,'Image too large');fs.writeFileSync(dest,bytes,{flag:'wx'});return {promptId:queued.prompt_id,seed,workflowSha256:digest(path.resolve(root,filename)),referenceSha256:digest(reference),license:c.imageLicenseEvidence};}await new Promise(r=>setTimeout(r,2000))}
 throw Error('ComfyUI timeout; check local queue before retry');
}
