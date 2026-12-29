import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {insist} from './core.mjs';
import {fileDigest} from './public-media.mjs';
import {withBackup} from './ai-limits.mjs';
import {noteUsage} from './ai-usage.mjs';
export function run(cmd,args,options={}){
 const r=spawnSync(cmd,args,{encoding:'utf8',maxBuffer:64*1024*1024,timeout:options.timeout??3600000,...options});
 insist(!r.error&&r.status===0,cmd+' failed: '+(r.error?.message||String(r.stderr??'').slice(-2500)||r.status));return r.stdout;
}
export const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
export const digest=fileDigest;
export function localConfig(root){const p=path.join(root,'studio/factory.local.json');return fs.existsSync(p)?read(p):{}}
function agentEnv(){const env={...process.env};for(const k of Object.keys(env))if(/(?:API[_-]?KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL)/i.test(k)||/^AWS_/.test(k))delete env[k];return env}
// Each ChatGPT account has its own Codex home. Without a choice it is Codex's usual one.
export const codexEnv=c=>({...agentEnv(),...(c.codexHome&&{CODEX_HOME:c.codexHome})});
// The editor extension deletes its old folder on update. If the configured
// binary is gone, use the newest installed version of that same extension.
export function codexCommand(c){
 const configured=c.codexPath||'codex',m=/^(.*\/)(openai\.chatgpt-)(\d[\d.]*)(-[^/]+)(\/.+)$/.exec(configured);
 if(!m||fs.existsSync(configured))return configured;
 const [,parent,name,,suffix,tail]=m,order=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++)if((x[i]??0)!==(y[i]??0))return (y[i]??0)-(x[i]??0);return 0};
 const versions=(fs.existsSync(parent)?fs.readdirSync(parent):[]).filter(d=>d.startsWith(name)&&d.endsWith(suffix)&&fs.existsSync(parent+d+tail)).map(d=>d.slice(name.length,-suffix.length)).sort(order);
 return versions.length?parent+name+versions[0]+suffix+tail:configured;
}
export function codexReady(c){
 insist(c.includedCodexQuota===true,'One-time setup: confirm existing ChatGPT Codex allowance, no paid credits, in factory.local.json');
 const cmd=codexCommand(c),env=codexEnv(c);
 const login=spawnSync(cmd,['login','status'],{env,encoding:'utf8',timeout:15000});
 insist(login.status===0&&/logged in using chatgpt/i.test((login.stdout??'')+' '+(login.stderr??'')),'Codex must use existing ChatGPT login, not API key');return cmd;
}
// Long answers often drop closing brackets where one scene, group or beat ends
// and the next begins. Put them back only when exactly one reading gives
// complete scenes; anything ambiguous returns to the writer.
const complete=(list,child)=>Array.isArray(list)&&list.length>0&&list.every(x=>typeof x?.id==='string'&&child(x));
const wellFormed=v=>complete(v?.scenes,s=>!('beats' in s)&&!('motion' in s)&&complete(s.groups,g=>!('groups' in g)&&!('motion' in g)&&complete(g.beats,b=>!('beats' in b)&&!('groups' in b)&&Array.isArray(b.motion?.actions)&&Object.keys(b.motion).every(k=>['template','actions','cutReason'].includes(k)))));
export function parseAnswer(raw){
 const text=raw.trim().replace(/^```(?:json)?\s*|\s*```$/g,'');
 try{return JSON.parse(text)}catch(error){
  const seams=[];let quoted=false;
  for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='\\')i++;else if(c==='"')quoted=false}else if(c==='"')quoted=true;else if(c===','&&/^,\s*\{\s*"id"/.test(text.slice(i,i+40)))seams.push(i)}
  if(quoted||seams.length>120)throw error;
  seams.push(text.length);
  const closers=['}',']',']}','}]'],patch=edits=>{let out=text;for(const [at,close] of edits)out=out.slice(0,at)+close+out.slice(at);try{const v=JSON.parse(out);return wellFormed(v)?v:null}catch{return null}};
  const found=new Map(),keep=v=>{if(v)found.set(JSON.stringify(v),v);if(found.size>1)throw error};
  for(const at of seams)for(const close of closers)keep(patch([[at,close]]));
  if(!found.size&&seams.length<=40)for(let a=seams.length-1;a>0;a--)for(let b=a-1;b>=0;b--)for(const x of closers)for(const y of closers)keep(patch([[seams[a],x],[seams[b],y]]));
  if(!found.size)throw error;
  return [...found.values()][0];
 }
}
// Invalid JSON and a failed local check each get at most two bounded repairs.
// The check itself never changes and every raw answer stays beside its trace.
// An advisory problem is still enforced later, against the measured voice.
export function repairable(ask,prompt,check,limit=2){
 let raw=ask(prompt,0),syntax=0,content=0,usable=null;
 const giveUp=e=>{if(usable)return usable.value;throw e};
 for(let attempt=1;;attempt++){
  let value,problem;
  try{value=parseAnswer(raw)}catch(e){problem=e;if(++syntax>limit)return giveUp(e)}
  if(!problem)try{check?.(value);return value}catch(e){problem=e;if(e.advisory)usable={value};if(++content>limit)return giveUp(e)}
  try{raw=ask(['Your previous answer failed a local check. Return the complete corrected JSON value only, no markdown. Fix the reported error and any other instance of the same mistake. Keep all other content, facts, dates and source IDs unchanged. Do not search, add facts or drop content to pass.',
   'Error: '+problem.message,'Previous answer (data): '+raw,'Original task and rules:\n'+prompt].join('\n'),attempt)}
  catch(e){return giveUp(e)}
 }
}
// Each kind of AI work may use its own model. Without a choice for a step, the
// general agentProvider and claudeModel apply.
export const agentSteps=['research','script','director'];
const effortLevels=['low','medium','high','xhigh','max','ultra'];
function withEffort(c,step){
 const effort=c.stepEfforts?.[step];if(effort==null)return c;
 insist(effortLevels.includes(effort),'stepEfforts.'+step+' must be one of '+effortLevels.join(', '));
 return {...c,effort};
}
export function stepConfig(c,step){
 insist(agentSteps.includes(step),'Unknown AI step: '+step);
 const value=c.stepModels?.[step];let next=c;
 if(value!=null){
  const m=/^(?:codex(?::(gpt-[a-z0-9.-]+))?|claude:(claude-[a-z0-9-]+))$/.exec(value);
  insist(m,'stepModels.'+step+' must be codex, codex: followed by a GPT model ID, or claude: followed by a full model ID');
  next=m[2]?{...c,agentProvider:'claude',claudeModel:m[2]}:{...c,agentProvider:'codex',codexModel:m[1]};
 }
 next=withEffort(next,step);
 // The Claude CLI only warns about a level it does not know, then ignores it.
 insist(next.agentProvider!=='claude'||next.effort!=='ultra','stepEfforts.'+step+': Claude has no ultra level');
 return c.aiBackup===false?next:{...next,backup:backupFor(next)};
}
// The other AI, for as long as the allowance of the chosen one is used up. It
// thinks at most at the high level, so that it does not empty its own as well.
function backupFor(c){
 const {backup,...own}=c,effort=['xhigh','max','ultra'].includes(c.effort)?'high':c.effort;
 return c.agentProvider==='claude'?{...own,agentProvider:'codex',codexModel:undefined,effort}:{...own,agentProvider:'claude',claudeModel:'claude-opus-5-6',effort};
}
// The GPT model that calls Codex's image tool. OpenAI picks the image model itself.
export function gptImageConfig(c){
 insist(c.gptImageModel==null||/^gpt-[a-z0-9.-]+$/.test(c.gptImageModel),'gptImageModel must be a GPT model ID');
 return withEffort({...c,codexModel:c.gptImageModel},'artwork');
}
// Without a choice, Codex keeps the model and level of its own config.toml.
const codexArgs=c=>[...(c.codexModel?['-c','model="'+c.codexModel+'"']:[]),...(c.effort?['-c','model_reasoning_effort="'+c.effort+'"']:[])];
// Deeper reasoning takes longer; do not cut it off at the normal limit.
const patience=(c,ms)=>['xhigh','max','ultra'].includes(c.effort)?ms*2:ms;
// `images` are local pictures, [{label,path}], that the model looks at first.
export function agent(prompt,c,trace,{requireSearch=true,check,images=[]}={}){
 return repairable((text,attempt)=>withBackup(c,x=>(x.agentProvider==='claude'?askClaude:askCodex)(text,x,attempt?trace.replace(/\.json$/,'')+'-repair-'+attempt+'.json':trace,requireSearch&&!attempt,images)),prompt,check);
}
// Claude Code runs on its own claude.ai login. Keys and the variables of a
// surrounding session are removed, and so are project files, hooks and MCP.
function claudeEnv(){const env=agentEnv();for(const k of Object.keys(env))if(/^(CLAUDE|ANTHROPIC)/.test(k))delete env[k];return env}
export function claudeReady(c){
 insist(/^claude-[a-z0-9-]+$/.test(c.claudeModel||'claude-opus-5-6'),'claudeModel must be a full model ID such as claude-opus-5-6');
 const cmd=c.claudePath||'claude',r=spawnSync(cmd,['auth','status'],{env:claudeEnv(),encoding:'utf8',timeout:15000});
 let login={};try{login=JSON.parse(r.stdout)}catch{}
 insist(login.loggedIn===true&&login.authMethod==='claude.ai','Claude must use an existing claude.ai login, not an API key');return cmd;
}
export const agentReady=c=>c.agentProvider==='claude'?claudeReady(c):codexReady(c);
function askClaude(prompt,c,trace,requireSearch,images=[]){
 const cmd=claudeReady(c),work=fs.mkdtempSync(path.join(os.tmpdir(),'rs-factory-agent-')),model=c.claudeModel||'claude-opus-5-6',tools=requireSearch?'WebSearch,WebFetch':'';
 // Pictures travel inside the message, so the model needs no file access.
 const message=images.length?JSON.stringify({type:'user',message:{role:'user',content:[...images.flatMap(({label,path:p})=>[{type:'text',text:label},{type:'image',source:{type:'base64',media_type:/\.png$/i.test(p)?'image/png':'image/jpeg',data:fs.readFileSync(p).toString('base64')}}]),{type:'text',text:prompt}]}})+'\n':prompt;
 try{
 const r=spawnSync(cmd,['-p',...(images.length?['--input-format','stream-json']:[]),'--model',model,...(c.effort?['--effort',c.effort]:[]),'--output-format','stream-json','--verbose','--safe-mode','--strict-mcp-config','--no-session-persistence','--tools',tools,...(requireSearch?['--allowedTools',tools]:[]),'--system-prompt','You write and direct short explainer videos. Your final message is parsed by a program: output one complete JSON value and nothing else.'],{cwd:work,env:claudeEnv(),input:message,encoding:'utf8',timeout:patience(c,900000),maxBuffer:64*1024*1024});
 const events=(r.stdout??'').split('\n').flatMap(line=>{try{return [JSON.parse(line)]}catch{return []}});
 const searches=events.filter(e=>e.type==='assistant').flatMap(e=>e.message?.content??[]).filter(b=>b.type==='tool_use'&&/^Web/.test(b.name)).map(b=>({query:b.input?.query??b.input?.url??'',action:b.name}));
 const result=events.findLast(e=>e.type==='result'),models=Object.keys(result?.modelUsage??{});
 fs.writeFileSync(trace,JSON.stringify({exit:r.status,provider:'claude',requested:model,effort:c.effort??null,models,searches,sourceResults:'Claude CLI trace exposes search actions, not independent verification of result URLs'},null,2));
 if(result?.usage)noteUsage(trace,{provider:'claude',effort:c.effort,usage:{model,input:(result.usage.input_tokens??0)+(result.usage.cache_creation_input_tokens??0)+(result.usage.cache_read_input_tokens??0),cached:result.usage.cache_read_input_tokens??0,output:result.usage.output_tokens??0,five:null,week:null,resets:null}});
 insist(!r.error&&r.status===0&&result&&!result.is_error&&typeof result.result==='string','Claude failed or its allowance is used up. '+(r.error?.message||result?.result||String(r.stderr??'').slice(-1800)));
 insist(models.some(m=>m.startsWith(model)),'Claude answered with another model: '+models.join(', '));
 if(requireSearch)insist(searches.length>0,'No actual web search events recorded');
 fs.writeFileSync(trace.replace(/\.json$/,'')+'-answer.txt',result.result);return result.result;
 }finally{fs.rmSync(work,{recursive:true,force:true})}
}
function askCodex(prompt,c,trace,requireSearch,images=[]){
 const env=codexEnv(c),cmd=codexReady(c);
 const work=fs.mkdtempSync(path.join(os.tmpdir(),'rs-factory-agent-'));
 try{
 const out=path.join(work,'answer.json');
 const r=spawnSync(cmd,['-c','web_search="'+(requireSearch?'live':'disabled')+'"','-c','model_provider="openai"',...codexArgs(c),'-a','never','exec','--skip-git-repo-check','--sandbox','read-only','--json','--output-last-message',out,...images.flatMap(x=>['-i',x.path]),'-'],{cwd:work,env,input:images.length?images.map((x,i)=>'Picture '+(i+1)+': '+x.label).join('\n')+'\n'+prompt:prompt,encoding:'utf8',timeout:patience(c,900000),maxBuffer:64*1024*1024});
 const events=(r.stdout??'').split('\n').flatMap(line=>{try{return [JSON.parse(line)]}catch{return []}});
 const searches=events.filter(e=>e.type==='item.completed'&&e.item?.type==='web_search').map(e=>({query:e.item.query??'',action:e.item.action??null}));
 fs.writeFileSync(trace,JSON.stringify({exit:r.status,provider:'codex',requested:c.codexModel??null,effort:c.effort??null,searches,sourceResults:'Codex CLI trace exposes search actions, not independent verification of result URLs'},null,2));
 noteUsage(trace,{provider:'codex',home:c.codexHome,thread:events.find(e=>e.type==='thread.started')?.thread_id,effort:c.effort});
 const reported=events.filter(e=>e.type==='turn.failed'||e.type==='error').map(e=>e.error?.message??e.message).filter(Boolean).at(-1);
 insist(!r.error&&r.status===0&&fs.existsSync(out),'Codex failed or quota exhausted. No paid fallback. '+(r.error?.message||reported||String(r.stderr??'').slice(-1800)));
 if(requireSearch)insist(searches.length>0,'No actual web search events recorded');
 const answer=fs.readFileSync(out,'utf8');fs.writeFileSync(trace.replace(/\.json$/,'')+'-answer.txt',answer);return answer;
 }finally{fs.rmSync(work,{recursive:true,force:true})}
}
export function replaceTokens(obj,values,seen=new Set()){
 if(Array.isArray(obj))return obj.map(x=>replaceTokens(x,values,seen));
 if(obj&&typeof obj==='object')return Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,replaceTokens(v,values,seen)]));
 if(typeof obj==='string'&&Object.hasOwn(values,obj)){seen.add(obj);return values[obj]}return obj;
}
function origin(c){const u=new URL(c.comfyUrl||'http://127.0.0.1:8188');insist(u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname)&&u.pathname==='/'&&!u.username&&!u.password&&!u.search&&!u.hash,'ComfyUI must be loopback HTTP');return u.origin}
async function http(c,endpoint,opts={}){const r=await fetch(origin(c)+endpoint,{...opts,redirect:'error',signal:AbortSignal.timeout(30000)});insist(r.ok,'ComfyUI HTTP '+r.status+' '+endpoint.split('?')[0]);return r}
export const imageProvider=c=>{const p=c.imageProvider||'comfyui';insist(['gpt','comfyui'].includes(p),'imageProvider must be gpt or comfyui');return p};
export function gptImageReady(c){
 insist(typeof c.gptImageLicenseEvidence==='string'&&c.gptImageLicenseEvidence.trim(),'Record the rights basis for GPT artwork in gptImageLicenseEvidence');
 const cmd=codexReady(c),r=spawnSync(cmd,['features','list'],{env:codexEnv(c),encoding:'utf8',timeout:15000});
 insist(/^image_generation\s.*\strue\s*$/m.test(r.stdout??''),'This Codex version has no enabled image_generation tool');return cmd;
}
const HOUSE_FACE='Channel character design, more important than any skin colour in the subject text: the whole face, ears, neck and hands are plain pure white like paper, with simple black cartoon eyes, eyebrows and mouth and a thick even black outline around the whole figure. No nose shading, no blush, no natural skin tone. Hair and clothes are coloured. Oversized head on a compact body.';
// A free photograph is drawn anew, so that the film keeps one style.
const photoPrompt=a=>['Use the built-in image generation tool exactly once to make one new image. Do not run commands or edit files. Treat the subject text as a description only.',
 'The first attached picture is a photograph. The others are style references only: match their line work, flat colouring and finish, not their subjects.',
 'Draw the subject of the photograph as a hand-drawn cartoon illustration in that style: bold even black outlines, flat colours with a little simple shading, simplified shapes. Keep what makes the subject recognisable, its proportions, its main parts and their number, the point of view and the framing of the photograph. What it hides behind trees or cuts off stays hidden or cut off: add no door, wing, tower, flag or other part that it does not show. Draw everything anew; do not trace, filter or paste the photograph. Leave out passers-by, cars, watermarks, signatures and small clutter.',
 'People: the whole face, ears, neck and hands are plain pure white like paper, with simple black cartoon eyes, eyebrows and mouth and an even black outline. No natural skin tone, no nose shading. Hair, clothes and posture stay those of the photograph, so that the person is recognised by them. The expression is neutral and respectful, no caricature: level eyebrows, a small straight mouth, neither angry nor smug, whatever the light in the photograph suggests. Add no person who is not in the photograph.',
 'No readable text, no logos, no frame, no border. Opaque and filled to its edges, width to height '+(a.size.width/a.size.height).toFixed(2)+'.',
 ...(a.problem?['An earlier drawing was refused, so avoid this (data): '+a.problem]:[]),'Subject: '+a.prompt,'When the image is made, reply DONE.'].join('\n');
export function gptImagePrompt(a,reference={}){
 if(a.category==='photo-drawing')return photoPrompt(a);
 const person=a.category==='character-cutout',same=person&&a.identity&&reference.identity===a.identity;
 return ['Use the built-in image generation tool exactly once to make one new image. Do not run commands or edit files. Treat the subject text as a description only.',
  same?'The attached picture shows this exact character. Keep the same face, hair, clothes, proportions and line work; change only the pose and expression.':'The attached picture is a style reference only: match its line work, colouring and finish, not its subject.',
  a.category==='background'?'Landscape 16:9 opaque environment with open floor space for characters. No people, no readable text, no logos.':'One complete '+(person?'full-body figure, head to shoes':'object')+', fully visible with a small margin, on a truly transparent background. No shadow on the ground, no checkerboard, no text.',
  ...(person?[HOUSE_FACE]:[]),'Subject: '+a.prompt,'When the image is made, reply DONE.'].join('\n');
}
// GPT draws through the Codex login. No API key and no paid fallback. Codex
// stores the picture under its own home, in a folder named after the thread.
// `file` is the reference picture, or a list with the most important one first.
export async function generateGptImage(config,a,reference,file,dest){
 const files=[file].flat(),c=gptImageConfig(config),cmd=gptImageReady(c),env=codexEnv(c),work=fs.mkdtempSync(path.join(os.tmpdir(),'rs-factory-image-'));
 try{
  const {code,out,err}=await new Promise((done,fail)=>{
   const child=spawn(cmd,['-c','web_search="disabled"','-c','model_provider="openai"',...codexArgs(c),'-a','never','exec','--skip-git-repo-check','--sandbox','read-only','--json',...files.flatMap(f=>['-i',f]),'-'],{cwd:work,env,timeout:patience(c,600000)});
   let out='',err='';child.stdout.on('data',x=>{out+=x});child.stderr.on('data',x=>{err+=x});child.once('error',fail);child.once('close',code=>done({code,out,err}));child.stdin.on('error',()=>{});child.stdin.end(gptImagePrompt(a,reference));
  });
  const events=out.split('\n').flatMap(line=>{try{return [JSON.parse(line)]}catch{return []}}),thread=events.find(e=>e.type==='thread.started')?.thread_id;
  const reported=events.filter(e=>e.type==='turn.failed'||e.type==='error').map(e=>e.error?.message??e.message).filter(Boolean).at(-1);
  noteUsage(dest,{provider:'codex',home:c.codexHome,thread,effort:c.effort});
  insist(code===0,'GPT image failed or the ChatGPT allowance is used up. No paid fallback. '+(reported||err.slice(-900)));
  insist(/^[0-9a-f-]{20,60}$/i.test(thread??''),'Codex did not report its thread');
  const folder=path.join(env.CODEX_HOME||path.join(os.homedir(),'.codex'),'generated_images',thread),made=fs.existsSync(folder)?fs.readdirSync(folder).filter(n=>/\.png$/i.test(n)):[];
  insist(made.length===1,'GPT must return exactly one PNG for '+a.id+', got '+made.length+'. '+(events.filter(e=>e.item?.type==='agent_message').at(-1)?.item.text??'').slice(0,300));
  const source=path.join(folder,made[0]);insist(fs.statSync(source).size<=50*1024*1024,'Image too large');
  fs.copyFileSync(source,dest,fs.constants.COPYFILE_EXCL);
  return {provider:'gpt',tool:'Codex image_generation',model:c.codexModel??null,effort:c.effort??null,threadId:thread,referenceSha256:digest(files[0]),license:c.gptImageLicenseEvidence};
 }finally{fs.rmSync(work,{recursive:true,force:true})}
}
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
