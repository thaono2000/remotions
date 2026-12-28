import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {insist} from './core.mjs';
import {localConfig,stepConfig} from './factory-providers.mjs';
import {atomic} from './v3-cache.mjs';

// The only settings the dashboard may change. Everything else in
// factory.local.json (paths, rights, quota confirmation) stays hand-edited.
// Models that need paid usage credits are left out on purpose.
const claudeModels=[['claude-opus-5-6','Claude Opus 5.6'],['claude-sonnet-5-6','Claude Sonnet 5.6'],['claude-haiku-5-5','Claude Haiku 5.5']];
const levels=['low','medium','high','xhigh','max'],known=[...levels,'ultra'];
const fallback=claudeModels[0][0],why=(ok,text)=>ok?null:text;
const codexHome=()=>process.env.CODEX_HOME||path.join(os.homedir(),'.codex');
// Codex keeps the models this account may pick, and the levels of each, on disk.
// Without that list only Codex's own default stays selectable.
export function codexCatalog(home=codexHome()){
 let models=[],top='';
 try{models=JSON.parse(fs.readFileSync(path.join(home,'models_cache.json'),'utf8')).models
  .filter(m=>m.visibility==='list'&&/^gpt-[a-z0-9.-]+$/.test(m.slug))
  .map(m=>({id:m.slug,label:String(m.display_name||m.slug),efforts:known.filter(x=>(m.supported_reasoning_levels??[]).some(l=>l.effort===x)),usual:m.default_reasoning_level??null}))}catch{models=[]}
 try{top=fs.readFileSync(path.join(home,'config.toml'),'utf8').split(/^\s*\[/m)[0]}catch{}
 const own=key=>new RegExp('^\\s*'+key+'\\s*=\\s*["\']([^"\']+)["\']','m').exec(top)?.[1]??null;
 return {models,model:own('model'),effort:own('model_reasoning_effort')};
}
// An account that has just been added has no list of its own yet.
function accountCatalog(c){
 const own=codexCatalog(c.codexHome);
 return own.models.length||!c.codexHome?own:{...own,models:codexCatalog().models};
}
function gptOptions(prefix,catalog,current,blocked){
 const own=catalog.models.find(m=>m.id===catalog.model),listed=current&&!catalog.models.some(m=>m.id===current)?[{id:current,label:current,efforts:levels,usual:null}]:[];
 const option=(value,label,m)=>({value,label,blocked,group:'GPT qua Codex',efforts:m?.efforts??levels,usual:catalog.effort??m?.usual??null});
 return [option(prefix,'Theo cài đặt Codex'+(catalog.model?' ('+(own?.label??catalog.model)+')':''),own),
  ...[...catalog.models,...listed].map(m=>option(prefix+':'+m.id,m.label,m))];
}
const effortOf=(c,step)=>c.stepEfforts?.[step]??'';
function writer(c,step,catalog){
 let now;try{now=stepConfig({...c,stepEfforts:null},step)}catch{now=null}
 const model=now&&String(now.claudeModel||fallback),value=!now?'':now.agentProvider==='claude'?'claude:'+model:'codex'+(now.codexModel?':'+now.codexModel:'');
 // A model set by hand stays selectable, so saving another step never drops it.
 const custom=value.startsWith('claude:')&&!claudeModels.some(([id])=>id===model)?[[model,model]]:[];
 return {value,effort:effortOf(c,step),options:[...[...claudeModels,...custom].map(([id,label])=>({value:'claude:'+id,label,blocked:null,group:'Claude',efforts:levels,usual:null})),
  ...gptOptions('codex',catalog,now?.agentProvider==='claude'?null:now?.codexModel,why(c.includedCodexQuota===true,'chưa xác nhận hạn mức'))]};
}
export function modelSettings(c,catalog=accountCatalog(c)){
 return {
  research:writer(c,'research',catalog),script:writer(c,'script',catalog),
  artwork:{value:c.imageProvider==='gpt'?'gpt'+(c.gptImageModel?':'+c.gptImageModel:''):c.imageProvider||'comfyui',effort:effortOf(c,'artwork'),options:[
   ...gptOptions('gpt',catalog,c.gptImageModel,why(c.includedCodexQuota===true&&!!c.gptImageLicenseEvidence,'chưa xác nhận hạn mức hoặc quyền dùng ảnh')),
   {value:'comfyui',label:'ComfyUI',blocked:why(c.localImageWorkflowAudited===true&&!!c.cutoutWorkflow&&!!c.backgroundWorkflow,'chưa cài workflow'),group:'Trên máy',efforts:[],usual:null}]},
  director:writer(c,'director',catalog),
 };
}
// Send a model, a level, or both. A level the new model lacks returns to its default.
export function store(root,next){
 const file=path.join(root,'studio/factory.local.json'),mode=fs.existsSync(file)?fs.statSync(file).mode&0o777:0o600;
 atomic(file,next);fs.chmodSync(file,mode);
}
export function saveModelSettings(root,input,catalog=accountCatalog(localConfig(root))){
 const c=localConfig(root);
 // On unless it was switched off: the other AI answers while an allowance is used up.
 if(typeof input?.backup==='boolean'){const next={...c,aiBackup:input.backup};store(root,next);return modelSettings(next,catalog)}
 const all=modelSettings(c,catalog),step=input?.step;
 insist(typeof step==='string'&&Object.hasOwn(all,step),'Khâu này không có trong danh sách');
 const picksModel=input.value!==undefined,picksEffort=input.effort!==undefined;
 insist(picksModel||picksEffort,'Chọn model hoặc mức suy luận trong danh sách');
 const choice=all[step].options.find(o=>o.value===(picksModel?input.value:all[step].value));
 insist(choice,'Model này không có trong danh sách');insist(!choice.blocked,choice.label+': '+choice.blocked);
 insist(!picksEffort||input.effort===''||choice.efforts.includes(input.effort),'Mức suy luận này không có trong danh sách của '+choice.label);
 const wanted=picksEffort?input.effort:all[step].effort,effort=choice.efforts.includes(wanted)?wanted:undefined;
 const next={...c};
 if(effort||c.stepEfforts)next.stepEfforts={...c.stepEfforts,[step]:effort};
 if(picksModel){
  if(step==='artwork'){const [provider,model]=choice.value.split(':');next.imageProvider=provider;next.gptImageModel=model}
  else next.stepModels={...c.stepModels,[step]:choice.value};
 }
 store(root,next);
 return modelSettings(next,catalog);
}
