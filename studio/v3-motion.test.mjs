import assert from 'node:assert/strict';
import {alphaAnchor,productionAnchor,phraseFrame,compileMotion} from './v3-motion.mjs';
import {actorBox,actorState,propState,cameraState} from '../packages/example/src/studio-v3/motion.mjs';
const raw=new Uint8Array(10*10*4);for(let y=2;y<8;y++)for(let x=2;x<7;x++)raw[(y*10+x)*4+3]=255;
const anchor=alphaAnchor(raw,10,10);assert.equal(anchor.anchorX,4.5);assert.equal(anchor.anchorY,8);assert.equal(anchor.visibleHeight,6);
assert.equal(productionAnchor(anchor,1122,1402,{offsetX:39.75,offsetY:-1}).anchorX,521.25);assert.equal(productionAnchor(anchor,1122,1402,{offsetX:39.75,offsetY:-1}).anchorY,1403);
const words=[{word:'What',start:0},{word:'really',start:1},{word:'happened',start:1.2},{word:'next',start:3}];
assert.equal(phraseFrame('really happened',words,0,120),30);assert.equal(phraseFrame('really happened',words,0,120,1),36);
assert.throws(()=>phraseFrame('missing',words,0,120));
assert.throws(()=>phraseFrame('What',[...words,{word:'What',start:2}],0,120));
const a={x:.5,ground:.9,height:.5,flip:false,art:{width:10,height:10,...anchor}};
const b=actorBox(a);assert.equal(b.visibleBottom,972);assert.equal(b.left+4.5*90,960);
const move=[{kind:'enter',role:'host',at:0,frames:15,fromX:.2}];
assert.equal(actorState({...a,role:'host'},move,15).x,.5);
assert.equal(actorState({...a,role:'host'},move,0).opacity,0);
assert.equal(propState({x:.2,y:.2,atFrame:0},0,[{kind:'prop-transfer',prop:0,at:0,frames:20,fromX:.2,toX:.6,fromY:.2,toY:.4}],20).x,.6);
const reveal=[{kind:'prop-reveal',prop:0,at:10,frames:20}];
assert.equal(propState({x:.2,y:.2,atFrame:0},0,reveal,9).opacity,0);
assert.equal(propState({x:.2,y:.2,atFrame:0},0,reveal,10).opacity,0);
assert.equal(propState({x:.2,y:.2,atFrame:0},0,reveal,10+reveal[0].frames).opacity,1);
assert.equal(propState({x:.2,y:.2,atFrame:0},0,reveal,10).scale,.82);
assert.equal(propState({x:.2,y:.2,atFrame:0},0,reveal,30).scale,1);
assert.equal(cameraState({scale:1,x:0,y:0},[{kind:'reframe',at:0,frames:10,from:{scale:1,x:0,y:0},to:{scale:1.1,x:0,y:0}}],10).scale,1.1);
const h='a'.repeat(64),mk=(id,pose,category='character-cutout')=>({id,path:'assets/'+id+'.png',sha256:h,width:10,height:10,status:'approved',category,alpha:true,identity:category==='character-cutout'?'news-host':undefined,styleFamily:category==='character-cutout'?'M-meme-cutout':undefined,pose});
const catalog=new Map([['idle',mk('idle','idle')],['surprise',mk('surprise','surprised')],['point',mk('point','point')],['prop',mk('prop','prop','prop')]]);
const anchors={idle:{...anchor,sha256:h},surprise:{...anchor,sha256:h},point:{...anchor,contactX:6,contactY:7,sha256:h}};
const plan={assets:[{id:'prop',path:'assets/prop.png',sha256:h}],scenes:[{id:'SC1',beats:[{id:'G-B',duration:120,background:'assets/bg.png',title:'WHY?',camera:{scale:1,x:0,y:0},actors:[{role:'host',x:.5,ground:.9,height:.5,flip:false,label:''}],props:[{path:'assets/prop.png',x:.72,y:.8,width:.05,atFrame:0}],overlays:[]}]}]};
const board={scenes:[{groups:[{id:'G',beats:[{at:0,actors:[{role:'host',asset:'idle'}],motion:{template:'signature',actions:[{kind:'headline',phrase:'What',seconds:1,reason:'Reveal the opening question'},{kind:'pose',role:'host',asset:'surprise',phrase:'really happened',reason:'React to the question'},{kind:'interaction',role:'host',asset:'point',prop:0,phrase:'next',seconds:.5,reason:'Connect the prop to the pointing hand'}]}}]}]}]};
const result=compileMotion(plan,board,{G:words},catalog,anchors);assert.equal(result.timeline.motionVersion,3);assert.equal(result.timeline.assets.length,4);assert.equal(result.report.semanticActions,3);assert.equal(result.report.beats[0].interactions,1);assert.ok(propState(plan.scenes[0].beats[0].props[0],0,result.timeline.scenes[0].beats[0].motion.actions,105).x>.5);
const registeredAnchors=Object.fromEntries(Object.entries(anchors).map(([id,m])=>[id,{...m,anchorY:9}]));assert.ok(registeredAnchors.idle.anchorY>registeredAnchors.idle.bottom);assert.doesNotThrow(()=>compileMotion(plan,board,{G:words},catalog,registeredAnchors));
const movementPlan=JSON.parse(JSON.stringify(plan));movementPlan.scenes.push({...JSON.parse(JSON.stringify(plan.scenes[0])),id:'SC2'});const movementBoard=JSON.parse(JSON.stringify(board));movementBoard.scenes.push({groups:movementBoard.scenes[0].groups.map(g=>({...g,beats:g.beats.map(b=>({...b,motion:{...b.motion,template:'movement'}}))}))});assert.doesNotThrow(()=>compileMotion(movementPlan,movementBoard,{G:words},catalog,anchors));
for(const [camera,ok] of [[{scale:1.1},true],[{scale:1.01},false],[{scale:1,x:120,y:-70},false]]){const pan=JSON.parse(JSON.stringify(board));pan.scenes[0].groups[0].beats[0].motion.actions.push({kind:'reframe',phrase:'What',seconds:1,reason:'Push toward the object',...camera});const run=()=>compileMotion(plan,pan,{G:words},catalog,anchors);ok?assert.doesNotThrow(run):assert.throws(run,/too small to see|camera x/)}
const bad=JSON.parse(JSON.stringify(board));bad.scenes[0].groups[0].beats[0].motion.actions=[];assert.throws(()=>compileMotion(plan,bad,{G:words},catalog,anchors));
const wrong=JSON.parse(JSON.stringify(board));wrong.scenes[0].groups[0].beats[0].motion.actions[1].asset='idle';assert.throws(()=>compileMotion(plan,wrong,{G:words},catalog,anchors));

// The next interaction cannot override the first before its cue.
const item={x:.2,y:.3,atFrame:0};
const interactions=[
 {kind:'interaction',prop:0,at:10,frames:10,fromX:.2,fromY:.3,toX:.5,toY:.6},
 {kind:'interaction',prop:0,at:40,frames:10,fromX:.5,fromY:.6,toX:.8,toY:.3}
];
const close=(v,target)=>assert.ok(Math.abs(v-target)<1e-8,v+' differs from '+target);
for(const [frame,x,y] of [[0,.2,.3],[9,.2,.3],[15,.35,.415],[20,.5,.6],[39,.5,.6],[45,.65,.415],[50,.8,.3]]){
 const state=propState(item,0,interactions,frame);
 close(state.x,x);close(state.y,y);
}

// Walk, then make contact with the actual hand at the new ground position.
for(const id of ['walk-a','walk-b']){
 catalog.set(id,mk(id,id));
 anchors[id]={...anchor,sha256:h};
}
const walkBoard=structuredClone(board);
walkBoard.scenes[0].groups[0].beats[0].motion.actions.push({
 kind:'walk',role:'host',assets:['walk-a','walk-b'],endAsset:'idle',
 phrase:'happened',toX:.64,toGround:.82,seconds:.7,reason:'Approach the counter'
});
for(const flip of [false,true]){
 const source=structuredClone(plan);
 source.scenes[0].beats[0].actors[0].flip=flip;
 const gripOnly={...anchors,point:{...anchor,sha256:h,grip:{x:6,y:7}}};
 const beat=compileMotion(source,walkBoard,{G:words},catalog,gripOnly).timeline.scenes[0].beats[0];
 const actor=actorState(beat.actors[0],beat.motion.actions,105);
 const prop=propState(beat.props[0],0,beat.motion.actions,105);
 close(actor.x,.64);close(actor.ground,.82);
 close((prop.x+prop.width/2)*1920,actorBox(actor).contact.x);
 close(prop.y*1080+prop.width*960,actorBox(actor).contact.y);
}

const poseOnly=structuredClone(board);
const opener=poseOnly.scenes[0].groups[0].beats[0].motion;
opener.actions=opener.actions.filter(x=>x.kind==='pose');
const metrics=compileMotion(plan,poseOnly,{G:words},catalog,anchors).report.beats[0];
assert.equal(metrics.motionCoverage,0);
assert.equal(metrics.maxIdleFrames,90);
opener.actions[0].phrase='';
assert.throws(()=>compileMotion(plan,poseOnly,{G:words},catalog,anchors),/timed visual change/);
console.log('PASS motion, chained interactions, hand position after walking and timed holds');
