import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {safeMediaPath,collectMedia,withPublicMedia,fileDigest} from './public-media.mjs';
import {smokeTimeline} from './smoke-timeline.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const registry=JSON.parse(fs.readFileSync(path.join(root,'asset-library/asset-registry.json'),'utf8'));
const timeline=smokeTimeline(registry);
assert.equal(timeline.duration,90);
assert.equal(collectMedia(timeline).length,5);
for(const bad of ['../x.png','assets/../x.png','/tmp/x.png','assets/.hidden.png','assets\\x.png','studio/projects/EP/.env','packages/example/public/assets/a.png'])assert.throws(()=>safeMediaPath(bad));
assert.throws(()=>collectMedia({...timeline,assets:timeline.assets.slice(1)}));
assert.throws(()=>collectMedia({...timeline,assets:[...timeline.assets,{...timeline.assets[0],sha256:'f'.repeat(64)}]}));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'studio-media-test-'));
try{
  const source=path.join(tmp,'assets','a.png');fs.mkdirSync(path.dirname(source));fs.writeFileSync(source,'fixture');
  const small={assets:[{path:'assets/a.png',sha256:fileDigest(source)}],scenes:[{beats:[{background:'assets/a.png',actors:[],overlays:[],props:[]}],audio:[]}]};
  let publicDir;
  withPublicMedia(tmp,small,[],(stage)=>{publicDir=stage.publicDir;assert.equal(fileDigest(path.join(publicDir,'assets/a.png')),small.assets[0].sha256);assert.equal(fs.existsSync(path.join(publicDir,'props.json')),false)});
  assert.equal(fs.existsSync(publicDir),false);
  const cached=path.join(tmp,'assets','cached.png');
  fs.writeFileSync(cached,'cached pixels');
  const full={...small,assets:[...small.assets,{path:'assets/cached.png',sha256:fileDigest(cached)}]};
  withPublicMedia(tmp,full,[],stage=>{
    assert.equal(stage.records.length,1);
    assert.equal(fs.existsSync(path.join(stage.publicDir,'assets/cached.png')),false);
    assert.deepEqual(JSON.parse(fs.readFileSync(stage.props,'utf8')).timeline,small);
  },small);
  const changed={...small,assets:[{...small.assets[0],sha256:'b'.repeat(64)}]};
  assert.throws(()=>withPublicMedia(tmp,full,[],()=>{},changed),/differs from registered/);
  fs.writeFileSync(cached,'corrupt');
  assert.throws(()=>withPublicMedia(tmp,full,[],()=>{},small),/Source media hash mismatch/);
  fs.writeFileSync(source,'changed');assert.throws(()=>withPublicMedia(tmp,small,[],()=>{throw Error('must not reach callback')}));
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
console.log('PASS: smoke asset paths, allowlist, hashes and staging cleanup');
