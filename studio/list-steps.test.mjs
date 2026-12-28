import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {listStep,listSteps} from './web/board.js';
import {storage} from './storage.mjs';

const at=(stage,key,more={})=>{const x=listStep({status:{stage},...more},key);return [listSteps[x.at]??'Xong',x.flag,x.sure]};
test('An episode stands at the step of its stage',()=>{
 assert.deepEqual(at('RESEARCH','running'),['Nghiên cứu','run',true]);
 assert.deepEqual(at('SCRIPT_READY','script'),['Duyệt','wait',true]);
 assert.deepEqual(at('ASSETS_AND_VOICE','stopped'),['Dựng video','stop',true]);
 assert.deepEqual(at('COMPLETED','publish'),['Đăng','wait',true]);
 assert.deepEqual(at('COMPLETED','posted'),['Xong','done',true]);
});
test('A blocked episode stands where its last run ended, or says that this is unknown',()=>{
 assert.deepEqual(at('BLOCKED','stopped',{lastStage:'WRITING'}),['Kịch bản','stop',true]);
 assert.equal(listStep({status:{stage:'BLOCKED'}},'stopped').sure,false);
});
test('The storage figures carry the free space of the disk',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'studio-free-'));
 try{const x=storage(root);assert.ok(x.free>0);assert.deepEqual(x.episodes,{})}finally{fs.rmSync(root,{recursive:true})}
});
