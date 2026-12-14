import assert from 'node:assert/strict';
import {buildBoard} from './factory-core.mjs';
import {planTimeline} from './core.mjs';
import {poseAnchor,compileMotion} from './v3-motion.mjs';
import {actorState,propState} from '../packages/example/src/studio-v3/motion.mjs';
import {sceneKey} from './v3-cache.mjs';
import {verifyVisualRepair} from './v3-qa.mjs';
import {silentSubset} from './v3-render.mjs';

const sha256='a'.repeat(64);
const index=new Map();
function register(id,category){
 const asset={id,path:'assets/'+id+'.png',width:100,height:100,alpha:true,category,
  identity:'news-host',pose:id,styleFamily:'M-meme-cutout',sha256,status:'approved'};
 index.set(id,asset);
 return asset;
}
register('bakery','background');
register('oven','prop');
register('paper','document');
const pixels=new Uint8Array(100*100*4);
for(let y=10;y<90;y++)for(let x=15;x<85;x++)pixels[(y*100+x)*4+3]=255;
const idle=register('idle','character-cutout'),surprise=register('surprised','character-cutout');
const anchors={
 idle:{...poseAnchor(pixels,idle,{sha256,grip:{x:25,y:60}}),sha256},
 surprised:{...poseAnchor(pixels,surprise,{sha256,grip:{x:75,y:40}}),sha256}
};
assert.throws(()=>poseAnchor(pixels,idle,{sha256,grip:{x:0,y:0}}),/opaque/);
assert.throws(()=>poseAnchor(pixels,idle,{sha256:'bad',grip:{x:25,y:60}}),/hash/);

const project={schemaVersion:1,id:'pilot',fps:30,size:[1920,1080]};
const script={groups:[{id:'G',en:'What what. Another oven. Expand.',vi:'Mua lò mới.',direction:'Playful'}]};
const audio={G:{sampleRate:24000,samples:144000,path:'studio/projects/pilot/audio/G.wav'}};
const words={G:['What','what','another','oven','expand'].map((word,i)=>({word,start:[0,.6,2,2.5,3][i]}))};
const reason='React to a change in the cost';
function compile({flip=false,poses=anchors,prop={asset:'oven',x:.56,width:.2,floor:.9},extra=[]}={}){
 const actor={role:'host',asset:'idle',x:.28,ground:.9,height:.55,flip};
 const beats=[
  {id:'intro',phrase:'',meaning:'Opening',background:'bakery',actors:[actor],props:[{asset:'paper',heldBy:'host',width:.06}],
   motion:{template:'signature',actions:[
    {kind:'enter',role:'host',phrase:'',seconds:.3,fromX:-.1,reason},
    {kind:'pose',role:'host',asset:'surprised',phrase:'What what',wordOffset:1,reason}]}},
  {id:'shop',phrase:'another oven',meaning:'Add capacity',background:'bakery',actors:[actor],props:[prop],
   motion:{template:'analogy',actions:[{kind:'prop-reveal',prop:0,phrase:'expand',reason},...extra]}}
 ];
 const board=buildBoard({scenes:[{id:'SC',groups:[{id:'G',beats}]}]},words,audio);
 const plan=planTimeline(project,script,board,audio,index);
 return compileMotion(plan,board,words,index,poses,['evidence']);
}
const {timeline,report}=compile();
const [scene]=timeline.scenes,[intro,shop]=scene.beats;
assert.equal(report.beats[1].pictureAction,true);
assert.equal(intro.motion.actions[1].at,18);
assert.equal(actorState(intro.actors[0],intro.motion.actions,5).x,.28);
const paper=(beat,frame)=>propState(beat.props[0],0,beat.motion.actions,frame,beat.actors);
assert.equal(paper(intro,0).opacity,0);
assert.ok(paper(intro,18).x>paper(intro,17).x);
assert.ok(paper(intro,18).y<paper(intro,17).y);
const mirrored=compile({flip:true}).timeline.scenes[0].beats[0];
assert.equal(paper(mirrored,18).x,paper(intro,17).x);
assert.throws(()=>compile({poses:{...anchors,surprised:{...anchors.surprised,grip:null}}}),/measured grip/);
assert.ok(Math.abs(shop.props[0].y+.2*1920/1080-.9)<1e-10);
assert.equal(propState(shop.props[0],0,shop.motion.actions,29).opacity,0);
assert.equal(propState(shop.props[0],0,shop.motion.actions,60).opacity,1);
assert.throws(()=>compile({extra:[{kind:'prop-transfer',phrase:'',prop:0,toX:.3,toY:.2,reason}]}),/Fixed prop/);
assert.throws(()=>compile({extra:[{kind:'card',phrase:'',text:'Add capacity',sourceId:'evidence',reason,x:.58}]}),/analogy/);
assert.throws(()=>compile({prop:{asset:'paper',heldBy:'host',width:.1,floor:.9}}),/one prop placement/);
const insert={asset:'paper',x:.55,y:.38,width:.14,insert:true};
assert.equal(compile({prop:insert}).timeline.scenes[0].beats[1].props[0].insert,true);
assert.throws(()=>compile({prop:{...insert,width:.04}}),/Enlarge/);

assert.ok(compile({prop:{...insert,x:.2,y:.43}}).report.beats[1].layoutWarnings.some(w=>w.includes('covers actor')));
const key=s=>sceneKey(s,timeline,.5,['renderer']);
const revision=structuredClone(scene);
revision.beats[0].meaning='Revised notes';
revision.beats[0].motion.actions[0].reason='Different explanation';
assert.equal(key(revision),key(scene));
const revisedPlan={...timeline,scenes:[revision]};
assert.throws(()=>verifyVisualRepair(timeline,revisedPlan,['SC']),/no visuals/);
revision.beats[1].props[0].x+=.04;
assert.notEqual(key(revision),key(scene));
assert.deepEqual(verifyVisualRepair(timeline,revisedPlan,['SC']),['SC']);
assert.throws(()=>verifyVisualRepair(timeline,revisedPlan,[]),/healthy scene/);
const drifted=structuredClone(revisedPlan);
drifted.scenes[0].audio[0].from++;
assert.throws(()=>verifyVisualRepair(timeline,drifted,['SC']),/changed narration/);
const stage=silentSubset(timeline,[scene]);
assert.equal(stage.scenes[0].audio.length,0);
assert.equal(scene.audio.length,1);
assert.ok(stage.assets.some(a=>a.id==='surprised'));
assert.equal(silentSubset(timeline,[]).assets.length,0);

const legacy=poseAnchor(pixels,idle,{sha256,contactX:25,contactY:60});
assert.deepEqual(legacy.grip,anchors.idle.grip);
assert.throws(()=>poseAnchor(pixels,idle,{sha256,contactX:25}),/conflicting/);
assert.throws(()=>poseAnchor(pixels,idle,{sha256,contactX:25,contactY:60,grip:{x:26,y:60}}),/conflicting/);
assert.throws(()=>poseAnchor(pixels,idle,{sha256,contactX:0,contactY:0}),/opaque/);
const aligned={...idle,alignment:{offsetX:6,offsetY:7}};
assert.equal(poseAnchor(pixels,aligned,{sha256,grip:{x:25,y:60}}).anchorX,44);
assert.equal(poseAnchor(pixels,aligned,{sha256,anchorX:48,anchorY:90,visibleHeight:80}).anchorX,48);
console.log('PASS limited animation, legacy hand points, placement and silent cache');
