import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {storage,cleanLeftovers,deleteEpisode} from './storage.mjs';

const root=fs.mkdtempSync(path.join(os.tmpdir(),'studio-storage-')),base=path.join(root,'studio/projects');
const put=(p,v)=>{const f=path.join(base,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,v);return f};
const used='a'.repeat(64),old='b'.repeat(64),cache='/renders/scene-cache-540p/';
const make=(id,stage)=>{put(id+'/factory/status.json',JSON.stringify({stage}));for(const k of [used,old]){put(id+cache+k+'.mp4','12345');put(id+cache+k+'.json','{}')}put(id+cache+'concat-preview.txt',"file '"+used+".mp4'\n")};
const gone=[],trash=dir=>{gone.push(path.basename(dir));fs.rmSync(dir,{recursive:true})};
try{
 make('AUTO-1','REVIEW_READY');make('AUTO-2','BLOCKED');make('AUTO-3','REVIEW_READY');make('EP002','REVIEW_READY');
 // A list naming a scene that is missing cannot be trusted.
 fs.rmSync(path.join(base,'AUTO-3'+cache+used+'.mp4'));
 const before=storage(root).episodes;
 assert.deepEqual(Object.keys(before),['AUTO-1','AUTO-2','AUTO-3']);assert.deepEqual(Object.values(before).map(e=>e.leftover),[7,0,0]);
 assert.deepEqual(cleanLeftovers(root),{bytes:7,files:2});
 assert.deepEqual(fs.readdirSync(path.join(base,'AUTO-1'+cache)).sort(),[used+'.json',used+'.mp4','concat-preview.txt']);
 assert.equal(fs.readdirSync(path.join(base,'AUTO-2'+cache)).length,5);assert.equal(fs.readdirSync(path.join(base,'EP002'+cache)).length,5);
 for(const id of ['EP002','../projects/AUTO-1','AUTO-9',''])assert.throws(()=>deleteEpisode(root,id,{trash}));
 put('AUTO-2/registry.json',JSON.stringify([{path:'studio/projects/AUTO-1/assets/x.png'}]));
 assert.throws(()=>deleteEpisode(root,'AUTO-1',{trash}),/AUTO-2 đang dùng hình/);
 put('AUTO-3/LOCK.json','{}');assert.throws(()=>deleteEpisode(root,'AUTO-3',{trash}),/đã khóa/);
 assert.deepEqual(gone,[]);
 deleteEpisode(root,'AUTO-2',{trash});assert.equal(deleteEpisode(root,'AUTO-1',{trash}).id,'AUTO-1');assert.deepEqual(gone,['AUTO-2','AUTO-1']);
 console.log('PASS: episode sizes, old scenes only, and guarded move to Trash');
}finally{fs.rmSync(root,{recursive:true})}
