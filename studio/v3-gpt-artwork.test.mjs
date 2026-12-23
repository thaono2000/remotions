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
test('a failed picture is retried once, then stops the job without leftovers',()=>sandbox(async(tmp,f,assets)=>{
 let tries=0;const flaky=async(c,a,r,file,dest)=>{if(!tries++)throw Error('busy');png(dest);return {provider:'gpt'}};
 await prepareArtwork(tmp,f,{assets:[person('idle','style')]},assets,config,{draw:flaky});assert.equal(tries,2);
 let all=0;await assert.rejects(prepareArtwork(tmp,f,{assets:[person('other','style')]},assets,config,{draw:async()=>{all++;throw Error('allowance used up')}}),/allowance used up/);
 assert.equal(all,2);assert.equal(fs.readdirSync(path.join(tmp,'assets')).length,1);
}));
test('the house face and the same character are asked for explicitly',()=>{
 const a=person('worried','idle');
 assert.match(gptImagePrompt(a,{identity:'maya'}),/this exact character/);assert.match(gptImagePrompt(a,{identity:'news-host'}),/style reference only/);
 assert.match(gptImagePrompt(a),/pure white/);assert.doesNotMatch(gptImagePrompt({category:'background',prompt:'Dock'}),/pure white/);
 assert.equal(imageProvider({}),'comfyui');assert.throws(()=>imageProvider({imageProvider:'other'}));
});
