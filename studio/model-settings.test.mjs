import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {modelSettings,saveModelSettings} from './model-settings.mjs';

const ready={includedCodexQuota:true,gptImageLicenseEvidence:'x',localImageWorkflowAudited:true,cutoutWorkflow:'a',backgroundWorkflow:'b',agentProvider:'claude',claudeModel:'claude-opus-5-6',imageProvider:'gpt'};
const box=(t,config)=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'models-')),file=path.join(root,'studio/factory.local.json');
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 fs.mkdirSync(path.dirname(file));fs.writeFileSync(file,JSON.stringify(config),{mode:0o600});
 return {root,read:()=>JSON.parse(fs.readFileSync(file,'utf8')),mode:()=>fs.statSync(file).mode&0o777};
};
test('a choice on screen changes only the three model fields',t=>{
 const b=box(t,{...ready,whisperModelPath:'/w',poseAnchorFile:''});
 const view=saveModelSettings(b.root,{writer:'claude:claude-sonnet-5-6',artist:'comfyui',whisperModelPath:'/other'});
 assert.deepEqual(b.read(),{...ready,whisperModelPath:'/w',poseAnchorFile:'',claudeModel:'claude-sonnet-5-6',imageProvider:'comfyui'});
 assert.equal(view.writer,'claude:claude-sonnet-5-6');assert.equal(b.mode(),0o600);
 // Codex keeps the last Claude model for the way back.
 saveModelSettings(b.root,{writer:'codex',artist:'gpt'});
 assert.equal(b.read().agentProvider,'codex');assert.equal(b.read().claudeModel,'claude-sonnet-5-6');
});
test('unknown or unready choices are refused and nothing is written',t=>{
 const config={agentProvider:'claude',imageProvider:'gpt'},b=box(t,config);
 for(const input of [null,{},{writer:'claude:claude-fable-5-2',artist:'gpt'},{writer:'codex',artist:'gpt'},{writer:'claude:claude-opus-5-6',artist:'comfyui'},{writer:'claude:claude-opus-5-6',artist:'other'}])
  assert.throws(()=>saveModelSettings(b.root,input),/danh sách|chưa/);
 assert.deepEqual(b.read(),config);
});
test('a model set by hand stays selectable, and defaults match the Factory',()=>{
 const view=modelSettings({...ready,claudeModel:'claude-custom-1'});
 assert.equal(view.writer,'claude:claude-custom-1');assert.ok(view.writers.some(x=>x.value===view.writer));
 const plain=modelSettings({});
 assert.equal(plain.writer,'codex');assert.equal(plain.artist,'comfyui');
});
