import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {inOrder} from './v3-paint.mjs';
import {shownDigest} from './v3-cache.mjs';
import {pictureRuns,pictureState} from '../packages/example/src/studio-v3/motion.mjs';

const art={path:'a.png',width:100,height:200,anchorX:50,anchorY:190,visibleHeight:180,left:10,right:90,top:5,bottom:190,grip:{x:80,y:90}};
const beat=(id,from,duration,actions,extra={})=>({id,from,duration,camera:{scale:1,x:0,y:0},actors:[{role:'host',x:.5,ground:.9,height:.5,flip:false,label:'',art}],props:[{path:'p.png',x:.2,y:.2,width:.1,atFrame:0}],overlays:[{path:'m.png',opacity:.8}],motion:{actions},...extra});
const scene=(...beats)=>({duration:beats.reduce((n,b)=>Math.max(n,b.from+b.duration),0),beats});
const drawn=(...actions)=>pictureRuns(scene(beat('B1',0,60,actions)));

test('a still scene is drawn once and shown for its whole length',()=>{
 assert.deepEqual(drawn(),[{frame:0,repeat:60}]);
});
test('every kind of movement is drawn on each frame that it changes',()=>{
 const items=[{label:'a',value:4,display:'4',countUp:true},{label:'b',value:2,display:'2'}],cued=items.map((x,i)=>({...x,at:10+i*20}));
 const at={at:10,frames:10};
 const kinds={
  enter:{role:'host',fromX:0},exit:{role:'host',fromX:.5,toX:1},walk:{role:'host',fromX:.2,toX:.5,fromGround:.9,toGround:.9,cycleFrames:2,art:[art,{...art,path:'w.png'}],endArt:art},
  'prop-reveal':{prop:0},'prop-transfer':{prop:0,fromX:.1,toX:.5,fromY:.1,toY:.1},interaction:{prop:0,role:'host',art,fromX:.1,toX:.5,fromY:.1,toY:.1},'map-reveal':{overlay:0},headline:{},card:{text:'x'},
  reframe:{from:{scale:1,x:0,y:0},to:{scale:1.2,x:0,y:0}},'data-bars':{items},'timeline-steps':{items},'flow-map':{items:cued}};
 for(const [kind,more] of Object.entries(kinds)){
  const runs=drawn({kind,...at,...more}),frames=runs.map(r=>r.frame);
  assert.equal(runs.reduce((n,r)=>n+r.repeat,0),60,kind);
  for(let f=12;f<19;f++)assert.ok(frames.includes(f),kind+' moves on frame '+f);
  assert.ok(runs.length<60,kind+' rests before or after');
 }
 // A pose leans for 18 frames and then holds.
 assert.ok(drawn({kind:'pose',...at,role:'host',art:{...art,path:'q.png',pose:'explain'}}).some(r=>r.frame===28));
});
test('a cut between two equal pictures still starts a new drawing',()=>{
 assert.deepEqual(pictureRuns(scene(beat('B1',0,30,[]),beat('B2',30,30,[]))),[{frame:0,repeat:30},{frame:30,repeat:30}]);
});
test('a held object follows the hand that holds it',()=>{
 const b=beat('B1',0,60,[{kind:'enter',role:'host',at:10,frames:10,fromX:0}]);b.props[0].heldBy='host';
 assert.equal(pictureState(b,5).props[0],null);
 assert.notEqual(pictureState(b,14).props[0].x,pictureState(b,15).props[0].x);
});
test('the compositor reads the frame in one place only',()=>{
 const code=fs.readFileSync(fileURLToPath(new URL('../packages/example/src/studio-v3/index.tsx',import.meta.url)),'utf8');
 assert.equal(code.match(/useCurrentFrame\(\)/g).length,1);
 assert.match(code,/pictureState\(beat, useCurrentFrame\(\)\)/);
 assert.doesNotMatch(code,/\bprogress\(|Math\.random|Date\.now|transition:|animation:/);
});
test('drawings that finish out of order are encoded in order, as often as they are shown',async()=>{
 const got=[],order=inOrder([{frame:0,repeat:2},{frame:2,repeat:1},{frame:3,repeat:3}],async p=>{await null;got.push(p)});
 order.add(3,'c');order.add(0,'a');await order.add(2,'b');await order.end();
 assert.deepEqual(got,['a','a','b','c','c','c']);
 const short=inOrder([{frame:0,repeat:1},{frame:1,repeat:1}],async()=>{});await short.add(0,'a');
 await assert.rejects(short.end(),/Missing drawing for frame 1/);
});
test('a shown file is read again only after it changed',()=>{
 const p=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'shown-')),'v.mp4');let reads=0;
 const read=f=>{reads++;return fs.readFileSync(f,'utf8')};
 try{
  fs.writeFileSync(p,'one');assert.equal(shownDigest(p,read),'one');assert.equal(shownDigest(p,read),'one');assert.equal(reads,1);
  fs.writeFileSync(p,'two');fs.utimesSync(p,1,1);assert.equal(shownDigest(p,read),'two');assert.equal(reads,2);
 }finally{fs.rmSync(path.dirname(p),{recursive:true})}
});
