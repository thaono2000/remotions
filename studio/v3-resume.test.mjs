// Exercise the real cache path with local fixture bytes only. Never invoke
// a model, an image service or a video renderer in the logic suite.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareArtwork} from './factory.mjs';
import {fingerprint,remember} from './v3-cache.mjs';
import {fileDigest} from './public-media.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const tmp=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'studio-v3-resume-')));
const factory=path.join(tmp,'factory');
const originalFetch=globalThis.fetch;
let calls=0;
globalThis.fetch=async()=>{calls++;throw Error('Offline fixture')};
try{
 fs.mkdirSync(path.join(tmp,'assets'));
 fs.mkdirSync(factory);
 const workflow=path.join(tmp,'workflow.json');
 fs.writeFileSync(workflow,JSON.stringify({
  local:{class_type:'Fixture',inputs:['__PROMPT__','__REFERENCE__','__PREFIX__','__SEED__']}
 }));
 const config={cutoutWorkflow:workflow,localImageWorkflowAudited:true,imageLicenseEvidence:'fixture'};
 const assets=[{id:'source',sha256:'f'.repeat(64)}];
 const request={id:'receipt',category:'prop',referenceId:'source',prompt:'Loan offer'};
 const draft={assets:[request]};
 const key=fingerprint({request,reference:assets[0].sha256,workflow:fileDigest(workflow),license:'fixture'});
 const dest=path.join(tmp,'assets','receipt-'+key.slice(0,16)+'.png');
 fs.writeFileSync(dest,'cached bytes');
 const record={id:request.id,requestHash:key,path:path.relative(root,dest).split(path.sep).join('/'),sha256:fileDigest(dest)};
 remember(path.join(factory,'image-cache'),'receipt-'+key.slice(0,20),key,record);
 const resume=options=>prepareArtwork(tmp,factory,draft,assets,{...config,...options});
 const cached=await resume();
 assert.equal(cached.serviceChecked,false);
 assert.deepEqual(cached.records,[record]);
 assert.equal(calls,0);
 await assert.rejects(resume({localImageWorkflowAudited:false}),/Audited/);
 fs.writeFileSync(dest,'changed bytes');
 await assert.rejects(resume(),/changed candidate/);
 assert.equal(calls,0);
 fs.unlinkSync(dest);
 await assert.rejects(resume(),/Offline fixture/);
 assert.equal(calls,1);
}finally{
 globalThis.fetch=originalFetch;
 fs.rmSync(tmp,{recursive:true,force:true});
}
console.log('PASS verified artwork reuse, changed file protection and lazy local service check');
