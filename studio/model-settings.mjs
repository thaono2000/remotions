import fs from 'node:fs';
import path from 'node:path';
import {insist} from './core.mjs';
import {localConfig} from './factory-providers.mjs';
import {atomic} from './v3-cache.mjs';

// The only settings the dashboard may change. Everything else in
// factory.local.json (paths, rights, quota confirmation) stays hand-edited.
// Models that need paid usage credits are left out on purpose.
const claudeModels=[['claude-opus-5-6','Claude Opus 5.6'],['claude-sonnet-5-6','Claude Sonnet 5.6'],['claude-haiku-5-5','Claude Haiku 5.5']];
const fallback=claudeModels[0][0];
export function modelSettings(c){
 const quota=c.includedCodexQuota===true,model=String(c.claudeModel||fallback);
 const claude=claudeModels.some(([id])=>id===model)?claudeModels:[...claudeModels,[model,model+' (đặt trong file cấu hình)']];
 const why=(ok,text)=>ok?null:text;
 return {
  writer:c.agentProvider==='claude'?'claude:'+model:'codex',
  artist:c.imageProvider||'comfyui',
  writers:[...claude.map(([id,label])=>({value:'claude:'+id,label,blocked:null})),
   {value:'codex',label:'Codex (đăng nhập ChatGPT)',blocked:why(quota,'chưa xác nhận hạn mức Codex')}],
  artists:[{value:'gpt',label:'GPT qua Codex',blocked:why(quota&&!!c.gptImageLicenseEvidence,'chưa xác nhận hạn mức hoặc quyền dùng ảnh GPT')},
   {value:'comfyui',label:'ComfyUI trên máy',blocked:why(c.localImageWorkflowAudited===true&&!!c.cutoutWorkflow&&!!c.backgroundWorkflow,'chưa cài workflow')}],
 };
}
export function saveModelSettings(root,input){
 const c=localConfig(root),now=modelSettings(c);
 const pick=(list,value,name)=>{
  const x=list.find(o=>o.value===value);
  insist(x,name+' không có trong danh sách');insist(!x.blocked,x?.label+': '+x?.blocked);
  return value;
 };
 const writer=pick(now.writers,input?.writer,'AI viết'),artist=pick(now.artists,input?.artist,'AI vẽ hình');
 const [agentProvider,claudeModel]=writer.split(':');
 const next={...c,agentProvider,...(claudeModel?{claudeModel}:{}),imageProvider:artist};
 const file=path.join(root,'studio/factory.local.json'),mode=fs.existsSync(file)?fs.statSync(file).mode&0o777:0o600;
 atomic(file,next);fs.chmodSync(file,mode);
 return modelSettings(next);
}
