import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {prepareArtwork} from './factory.mjs';
import {gptImagePrompt,imageProvider} from './factory-providers.mjs';
import {fileDigest} from './public-media.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const config={imageProvider:'gpt',gptImageLicenseEvidence:'fixture'};
// Real decodable cutout: transparent border around a white square.
const png=file=>assert.equal(spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','color=black@0:s=300x300,format=rgba,drawbox=100:100:100:100:white@1:replace=1:t=fill','-frames:v','1',file]).status,0);
const sandbox=async fn=>{
 const tmp=fs.mkdtempSync(path.join(root,'studio/projects/.gpt-test-')),f=path.join(tmp,'factory');fs.mkdirSync(f);
 try{const style=path.join(tmp,'style.png');png(style);await fn(tmp,f,[{id:'style',path:path.relative(root,style),sha256:fileDigest(style),identity:'news-host'}])}
 finally{fs.rmSync(tmp,{recursive:true,force:true})}
};
const person=(id,referenceId)=>({id,category:'character-cutout',identity:'maya',pose:id,referenceId,prompt:'Maya '+id});

test('new poses wait for the first pose, finished pictures are reused',()=>sandbox(async(tmp,f,assets)=>{
 const calls=[],draw=async(c,a,reference,file,dest)=>{calls.push([a.id,reference.id]);png(dest);return {provider:'gpt',license:'fixture'}};
 const d={assets:[person('worried','idle'),person('idle','style')]};
 const first=await prepareArtwork(tmp,f,d,assets,config,{draw});
 assert.deepEqual(calls,[['idle','style'],['worried','idle']]);
 assert.deepEqual(first.records.map(r=>r.id),['worried','idle']);
 const again=await prepareArtwork(tmp,f,d,assets,config,{draw});
 assert.equal(calls.length,2);assert.deepEqual(again.records,first.records);
}));
test('changing who draws keeps the finished pictures in both directions',()=>sandbox(async(tmp,f,assets)=>{
 const workflow='studio/comfy/cutout.workflow.json';
 let calls=0;const draw=async(c,a,r,file,dest)=>{calls++;png(dest);return {provider:'gpt',license:'fixture'}},d={assets:[person('worried','idle'),person('idle','style')]};
 const both={...config,localImageWorkflowAudited:true,imageLicenseEvidence:'fixture',cutoutWorkflow:workflow,backgroundWorkflow:workflow};
 const first=await prepareArtwork(tmp,f,d,assets,both,{draw});
 // ComfyUI is not running here: a picture that had to be drawn again would fail.
 const local=await prepareArtwork(tmp,f,d,assets,{...both,imageProvider:'comfyui',comfyUrl:'http://127.0.0.1:9',comfyPath:null},{draw});
 assert.equal(calls,2);assert.equal(local.serviceChecked,false);assert.deepEqual(local.records,first.records);
}));
test('a failed picture is retried once, then stops the job without leftovers',()=>sandbox(async(tmp,f,assets)=>{
 let tries=0;const flaky=async(c,a,r,file,dest)=>{if(!tries++)throw Error('busy');png(dest);return {provider:'gpt'}};
 await prepareArtwork(tmp,f,{assets:[person('idle','style')]},assets,config,{draw:flaky});assert.equal(tries,2);
 let all=0;await assert.rejects(prepareArtwork(tmp,f,{assets:[person('other','style')]},assets,config,{draw:async()=>{all++;throw Error('allowance used up')}}),/allowance used up/);
 assert.equal(all,2);assert.equal(fs.readdirSync(path.join(tmp,'assets')).length,1);
}));
test('a wrong picture is drawn again after another reference; what stays wrong is reported',()=>sandbox(async(tmp,f,assets)=>{
 const calls=[],draw=async(c,a,reference,file,dest)=>{calls.push([a.id,a.prompt,reference.id]);png(dest);return {provider:'gpt'}},box=(id,referenceId)=>({id,category:'prop',referenceId,prompt:'A box, '+id});
 const d={assets:[box('open','style'),box('shut','open')]},seen=[],fault={what:'The lid is open',vi:'Nắp mở',request:'The lid lies flat',reference:'style'};
 const inspect=stubborn=>async(list,requests)=>Object.fromEntries(list.map(r=>{const q=requests[r.id];seen.push(r.id+' after '+q.after);return [r.id,{fault:r.id==='shut'&&(stubborn||q.prompt!==fault.request)?fault:null}]}));
 const first=await prepareArtwork(tmp,f,d,assets,config,{draw,inspect:inspect(false),note:()=>{}});
 assert.deepEqual(calls,[['open','A box, open','style'],['shut','A box, shut','open'],['shut','The lid lies flat','style']]);
 assert.deepEqual(seen,['open after style','shut after open','shut after style']);assert.deepEqual(first.faults,[]);assert.deepEqual(first.requests.shut,{prompt:'The lid lies flat',after:'style'});
 // A job that continues takes the same way through the finished pictures.
 const again=await prepareArtwork(tmp,f,d,assets,config,{draw,inspect:inspect(false),note:()=>{}});assert.equal(calls.length,3);assert.deepEqual(again.records,first.records);
 const last=await prepareArtwork(tmp,f,d,assets,config,{draw,inspect:inspect(true),note:()=>{}});assert.equal(calls.length,4);assert.deepEqual(last.faults,[{id:'shut',what:fault.what,vi:fault.vi}]);assert.equal(last.records.length,2);
}));
test('a paper that lost its white is repaired, also one drawn before this check',()=>sandbox(async(tmp,f,assets)=>{
 const workflow='studio/comfy/cutout.workflow.json',local={...config,imageProvider:'comfyui',localImageWorkflowAudited:true,imageLicenseEvidence:'fixture',cutoutWorkflow:workflow,backgroundWorkflow:workflow};
 // Grey surroundings and a cream inside, both see-through, around a dark frame.
 const empty=file=>{const raw=Buffer.alloc(300*300*4);for(let y=0;y<300;y++)for(let x=0;x<300;x++){const far=Math.max(Math.abs(x-150),Math.abs(y-150));raw.set(far<90?[250,248,233,0]:far<96?[20,30,90,255]:[208,208,210,0],(y*300+x)*4)}assert.equal(spawnSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','300x300','-i','-','-frames:v','1',file],{input:raw}).status,0)};
 const alpha=file=>spawnSync('ffmpeg',['-v','error','-i',file,'-f','rawvideo','-pix_fmt','rgba','-'],{maxBuffer:1e7}).stdout[(150*300+150)*4+3],sheet={id:'sheet',category:'prop',referenceId:'style',prompt:'A sheet'};
 const drawn=async()=>{const {records:[rec]}=await prepareArtwork(tmp,f,{assets:[sheet]},assets,{...local,imageProvider:'gpt'},{draw:async(c,a,r,file,dest)=>{empty(dest);return {provider:'local'}}});return path.join(root,rec.path)};
 const file=await drawn();assert.equal(alpha(file),0,'a picture with real transparency is left alone while it is drawn');
 assert.equal(alpha(await drawn()),255);const sha=fileDigest(file);await drawn();assert.equal(fileDigest(file),sha);
}));
test('the house face and the same character are asked for explicitly',()=>{
 const a=person('worried','idle');
 assert.match(gptImagePrompt(a,{identity:'maya'}),/this exact character/);assert.match(gptImagePrompt(a,{identity:'news-host'}),/style reference only/);
 assert.match(gptImagePrompt(a),/pure white/);assert.doesNotMatch(gptImagePrompt({category:'background',prompt:'Dock'}),/pure white/);
 assert.equal(imageProvider({}),'comfyui');assert.throws(()=>imageProvider({imageProvider:'other'}));
});
// A white block whose lowest row is the last row of the picture.
const touching=(file,width)=>assert.equal(spawnSync('ffmpeg',['-v','error','-y','-f','lavfi','-i','color=black@0:s=300x300,format=rgba,drawbox=100:100:100:100:white@1:replace=1:t=fill,drawbox=100:200:'+width+':100:white@1:replace=1:t=fill','-frames:v','1',file]).status,0);
test('a character that only touches the edge gets a margin, once',()=>sandbox(async(tmp,f,assets)=>{
 let calls=0;const draw=async(c,a,r,file,dest)=>{calls++;touching(dest,8);return {provider:'gpt'}},d={assets:[person('idle','style')]};
 const [rec]=(await prepareArtwork(tmp,f,d,assets,config,{draw})).records;
 assert.deepEqual([rec.width,rec.height],[312,312]);
 // Pictures drawn before this check are repaired without drawing them again.
 const drawn=path.join(root,rec.path);touching(drawn,8);
 const cache=path.join(f,'image-cache'),name=fs.readdirSync(cache)[0],saved=JSON.parse(fs.readFileSync(path.join(cache,name)));
 saved.value={...saved.value,sha256:fileDigest(drawn),width:300,height:300};fs.writeFileSync(path.join(cache,name),JSON.stringify(saved));
 for(let i=0;i<2;i++){const [again]=(await prepareArtwork(tmp,f,d,assets,config,{draw})).records;assert.equal(again.width,312);assert.equal(again.sha256,fileDigest(drawn))}
 assert.equal(calls,1);
}));
test('a character that is really cut off is drawn again, then refused',()=>sandbox(async(tmp,f,assets)=>{
 let calls=0;const draw=async(c,a,r,file,dest)=>{calls++;touching(dest,60);return {provider:'gpt'}};
 await assert.rejects(prepareArtwork(tmp,f,{assets:[person('idle','style')]},assets,config,{draw}),/Character idle is cut off at the bottom edge/);
 assert.equal(calls,2);assert.deepEqual(fs.readdirSync(path.join(tmp,'assets')),[]);
}));
