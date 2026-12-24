import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {estimateActivity,requireActivity} from './v3-qa.mjs';
import {validatePlan,minimumSettings,draftStills} from './factory-core.mjs';
import {fitFrames,fitLayout} from './v3-motion.mjs';
import {codexCommand} from './factory-providers.mjs';
import {startImageService} from './factory-doctor.mjs';

const plan=(beats,duration)=>({scenes:[{id:'SC01',from:0,duration,beats}]});
const beat=(from,actions=[],props=[])=>({from,props,motion:{actions}});

test('pose swaps alone are a slideshow; push-ins and moving props are not',()=>{
 const poses=[0,60,120,180,240,300].map(f=>beat(f,[{kind:'pose',at:30,frames:0}]));
 assert.ok(estimateActivity(plan(poses,360)).activeFraction<.2);
 assert.throws(()=>requireActivity(plan(poses,360)),/Predicted picture activity.*pose change alone/);
 const moving=[0,60,120,180,240,300].map(f=>beat(f,[{kind:'pose',at:30,frames:0},{kind:'reframe',at:20,frames:36}]));
 assert.ok(requireActivity(plan(moving,360))>.4);
 assert.equal(estimateActivity(plan([beat(0)],360)).activeFraction,0);
});
test('a new draft needs several places and Vietnamese review text',()=>{
 const draft=backgrounds=>({summary:'Tóm tắt nội dung',script:{groups:[{vi:'Dự luật đang chờ ký'}]},scenes:[{groups:[{beats:backgrounds.map(background=>({background}))}]}]});
 const req={minutes:.75};
 assert.equal(minimumSettings(.75),3);assert.equal(minimumSettings(5),9);assert.equal(minimumSettings(20),10);
 assert.ok(validatePlan(draft(['a','b','c','a']),req));
 assert.throws(()=>validatePlan(draft(['a','a','a']),req),/at least 3 different backgrounds/);
 assert.throws(()=>validatePlan(draft(['a','a','a','a','b','c']),req),/fills 4 of 6/);
 assert.throws(()=>validatePlan({...draft(['a','b','c']),summary:'סיכום'},req),/Vietnamese/);
});
test('one panel per beat is checked before any voice or artwork is made',()=>{
 const draft=motion=>({summary:'Tóm tắt nội dung',script:{groups:[{vi:'Dự luật đang chờ ký'}]},scenes:[{groups:[{id:'G01',beats:[{background:'a',motion},{background:'b'},{background:'c'}]}]}]});
 const card={kind:'card'},req={minutes:.75};
 assert.ok(validatePlan(draft({template:'data',actions:[card]}),req));
 assert.throws(()=>validatePlan(draft({template:'data',actions:[card,card]}),req),/split beat 1 of G01/);
 assert.throws(()=>validatePlan(draft({template:'analogy',actions:[card]}),req),/analogy beat/);
});
test('a draft with hardly any movement is sent back before artwork and voice',()=>{
 const en='word '.repeat(110).trim(),req={minutes:.75};
 const draft=moves=>({summary:'Tóm tắt nội dung',script:{groups:[{en,vi:'Dự luật đang chờ ký'}]},scenes:[{groups:[{id:'G01',beats:Array.from({length:12},(_,i)=>({background:'abcd'[i%4],motion:{template:'narration',actions:i<moves?[{kind:'reframe',seconds:1.2}]:[{kind:'pose'}]}}))}]}]});
 assert.throws(()=>validatePlan(draft(0),req),/only about 9%.*Add about 5 more/);
 assert.ok(validatePlan(draft(7),req));
});
test('short phrases shorten the animation, never the reading time',()=>{
 assert.equal(fitFrames('card',24,60),24);
 assert.equal(fitFrames('card',24,36),12);
 assert.equal(fitFrames('card',24,20),6); // still too late: the 0.8s check rejects it
 assert.equal(fitFrames('data-bars',30,30),18);
 assert.equal(fitFrames('pose',0,5),0);
});
test('an updated editor extension keeps Codex reachable',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'studio-codex-')),bin=v=>path.join(tmp,'openai.chatgpt-'+v+'-darwin-arm64/bin/codex');
 try{
  for(const v of ['26.9.1','26.10.2']){fs.mkdirSync(path.dirname(bin(v)),{recursive:true});fs.writeFileSync(bin(v),'')}
  assert.equal(codexCommand({codexPath:bin('26.9.1')}),bin('26.9.1'));
  assert.equal(codexCommand({codexPath:bin('26.8.0')}),bin('26.10.2'));
  assert.equal(codexCommand({}),'codex');
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});
test('ComfyUI autostart needs a configured local install',async()=>{
 const comfyUrl='http://127.0.0.1:9';
 await assert.rejects(startImageService({comfyUrl}));
 await assert.rejects(startImageService({comfyUrl,comfyDir:os.tmpdir()}),/not installed in comfyDir/);
 await assert.rejects(startImageService({comfyUrl:'http://example.com',comfyDir:os.tmpdir()}),/Loopback/);
});
test('framing slips are nudged into place and good framing is left alone',()=>{
 const art={width:600,height:800,anchorX:300,anchorY:780,visibleHeight:760,left:50,right:550,top:20,bottom:780},index=new Map([['host',{width:600,height:800}]]),anchors={host:art};
 const board=(x,actions)=>({scenes:[{groups:[{beats:[{actors:[{role:'host',asset:'host',x,ground:.94,height:.6}],motion:{actions}}]}]}]});
 const first=b=>b.scenes[0].groups[0].beats[0];
 const half=.6*1080*600/800/2/1920;
 const fixed=first(fitLayout(board(.1,[{kind:'reframe',scale:1.18,x:0,y:0},{kind:'data-bars',x:.9,y:.2}]),index,anchors));
 assert.ok(fixed.actors[0].x>=half&&fixed.actors[0].x<.2);
 assert.equal(fixed.motion.actions[1].x,.61);
 const cam=fixed.motion.actions[0],bottom=(.94*1080-540)*cam.scale+540+cam.y,left=(fixed.actors[0].x*1920-250*648/760-960)*cam.scale+960+cam.x;
 assert.ok(bottom<=1068&&left>=12);assert.ok(Math.abs(cam.x)<=.18*960+1e-6&&Math.abs(cam.y)<=.18*540+1e-6);
 const good=board(.3,[{kind:'reframe',scale:1.05,x:0,y:0},{kind:'card',x:.6,y:.25}]);
 assert.deepEqual(fitLayout(good,index,anchors),good);
 const covered=first(fitLayout(board(.7,[{kind:'card',x:.55,y:.4}]),index,anchors)).motion.actions[0];
 assert.ok(covered.x<.45);
});
test('beats that would stand still are named while the script is still text',()=>{
 const en='one two three four five six seven eight nine ten eleven twelve thirteen fourteen';
 const d=(...beats)=>({script:{groups:[{id:'G01',en}]},scenes:[{groups:[{id:'G01',beats:beats.map(([phrase,...at])=>({phrase,motion:{actions:at.map(p=>({kind:'pose',phrase:p}))}}))}]}]});
 assert.match(draftStills(d(['','one two'],['eight nine','ten']))[0],/beat 1 of G01 \(7 words\) has no pose change/);
 assert.match(draftStills(d(['','two']))[0],/stays still for 13 words/);
 assert.deepEqual(draftStills(d(['','four'],['eight nine','eleven'])),[]);
});
test('panels are not moved for an actor who walks or leaves',()=>{
 const art={width:600,height:800,anchorX:300,anchorY:780,visibleHeight:760,left:50,right:550,top:20,bottom:780},index=new Map([['host',{width:600,height:800}]]);
 for(const move of [{kind:'walk',role:'host',toX:.45},{kind:'exit',role:'host'}]){
  const board={scenes:[{groups:[{beats:[{actors:[{role:'host',asset:'host',x:.7,ground:.94,height:.6}],motion:{actions:[move,{kind:'card',x:.55,y:.24}]}}]}]}]};
  assert.deepEqual(fitLayout(board,index,{host:art}),board);
 }
});
test('short or decomposed Vietnamese lines count as Vietnamese',()=>{
 const d=vi=>({summary:'Tóm tắt nội dung',script:{groups:[{vi}]},scenes:[{groups:[{beats:['a','b','c'].map(background=>({background}))}]}]}),req={minutes:.75};
 for(const vi of ['Cái gì? Vì sao có phí này?','Dự luật đang chờ ký'.normalize('NFD')])assert.ok(validatePlan(d(vi),req));
 assert.throws(()=>validatePlan(d('What is this fee?'),req),/Vietnamese/);
});
