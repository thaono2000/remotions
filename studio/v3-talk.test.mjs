import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {mouthLevels,speaking} from './v3-talk.mjs';
import {digest} from './factory-providers.mjs';
import {pictureRuns,pictureState} from '../packages/example/src/studio-v3/motion.mjs';

const ROOT=path.resolve(import.meta.dirname,'..'),HOST=path.join(ROOT,'assets/channel-characters/news-host');
// The presenter standing still, as measured in v3-talk.mjs.
const host='9daecf1036be1dc719e564c56d6e7a45aecfa1603b028353e8a052b727d48e5e';
// Three syllables with a pause after them.
const voice=frames=>Int16Array.from({length:frames*800},(_,i)=>{const f=i/800;return f<30?Math.sin(i/9)*12000*Math.max(.05,Math.abs(Math.sin(f*Math.PI/10))):0});
const wav=pcm=>{const h=Buffer.alloc(44);h.write('RIFF');h.writeUInt32LE(36+pcm.length*2,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(24000,24);h.writeUInt32LE(48000,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length*2,40);return Buffer.concat([h,Buffer.from(pcm.buffer)])};
const art=(p,sha256)=>({path:p,width:1122,height:1402,left:232,right:848,top:30,bottom:1379,anchorX:561,anchorY:1402,visibleHeight:1349,sha256});
const story=()=>({scenes:[{id:'SC01',from:0,duration:60,audio:[{id:'G01',from:0,duration:60,path:'v.wav'}],beats:[
 {id:'B01',from:0,duration:20,title:'',camera:{scale:1,x:0,y:0},overlays:[],props:[],actors:[{role:'host',x:.3,ground:.9,height:.6,art:art('host.png',host)},{role:'nora',x:.7,ground:.9,height:.6,art:art('nora.png','b'.repeat(64))}],motion:{template:'stage',actions:[]}},
 {id:'B02',from:20,duration:40,title:'',camera:{scale:1,x:0,y:0},overlays:[],props:[],actors:[{role:'nora',x:.7,ground:.9,height:.6,art:art('nora.png','b'.repeat(64))}],motion:{template:'stage',actions:[]}}]}]});

test('the mouth opens on syllables, closes in a pause and never flickers',()=>{
 const levels=mouthLevels(voice(60),60);
 assert.equal(levels.length,60);assert.ok(levels.includes('2')&&levels.includes('1'));assert.match(levels.slice(36),/^0+$/);
 for(const run of levels.slice(3).match(/0+|1+|2+/g).slice(1,-1))assert.ok(run.length>=3,levels);
 assert.match(mouthLevels(new Int16Array(24000),30),/^0+$/,'silence keeps it closed');
});
test('only the presenter speaks, and every change is drawn',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'talk-'));
 try{
  fs.writeFileSync(path.join(dir,'v.wav'),wav(voice(60)));
  const still=pictureRuns(story().scenes[0]).length,t=speaking(story(),p=>path.join(dir,p)),[b,next]=t.scenes[0].beats;
  assert.equal(b.voice.levels.length,20);assert.equal(b.actors[0].art.mouth.own,0);
  assert.equal(b.actors[1].art.mouth,undefined);assert.equal(next.voice,undefined);
  const open=b.voice.levels.indexOf('2');assert.equal(pictureState(b,open).actors[0].mouth,2);assert.equal(pictureState(b,open).actors[1].mouth,undefined);
  assert.ok(pictureRuns(t.scenes[0]).length>still);
  assert.deepEqual(speaking(story(),p=>path.join(dir,p)),t,'the same voice gives the same picture');
  fs.writeFileSync(path.join(dir,'v.wav'),'nothing');assert.throws(()=>speaking(story(),p=>path.join(dir,p)),/Not a recording/);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
// The pictures are not in the repository.
test('all six pictures of the presenter have a measured mouth',{skip:!fs.existsSync(HOST)&&'no presenter pictures here'},()=>{
 const code=fs.readFileSync(path.join(ROOT,'studio/v3-talk.mjs'),'utf8');
 for(const n of fs.readdirSync(HOST).filter(n=>n.endsWith('.png')))assert.ok(code.includes(digest(path.join(HOST,n))),n+' was changed: measure its mouth again');
});
