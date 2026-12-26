import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {checkEnding,finishClosingGroup,directScenes,reviewBoard,shotList} from './v3-director.mjs';
import {buildBoard} from './factory-core.mjs';
import {planTimeline} from './core.mjs';
import {compileMotion} from './v3-motion.mjs';

const narration=en=>({groups:[{id:'end',en}]});
const transcript=text=>({end:text.split(' ').map(word=>({word}))});
for(const line of ['But the committee doesn’t…','But the committee doesn’t','We have to wait because.','And then...']){
 assert(checkEnding(narration(line)).blocking);
}
const finish=narration('But the committee doesn’t need permission.');
assert(!checkEnding(finish).blocking);
assert(checkEnding(finish,transcript("But the committee doesn't")).blocking);
assert(!checkEnding(finish,transcript("But the committee doesn't need permission")).blocking);
assert(!checkEnding(narration('He said “No.”')).blocking);
assert(checkEnding(narration('The choice was theirs.'),transcript('The choice was there')).warning);

const script={groups:[
 {id:'open',en:'What what. Why wait?',vi:'Vì sao?',direction:'Ask',sourceIds:['A']},
 {id:'shop',en:'Borrowing is expensive. The oven must wait.',vi:'Chi phí cao.',direction:'Explain',sourceIds:['B']}
]};
const broken={script:structuredClone(script),scenes:[{groups:[{id:'open'},{id:'shop',beats:[]}]}]};
broken.script.groups[1].en='The oven must...';
const correction={id:'shop',en:'The oven must wait.',vi:'Phải đợi.',beats:[{id:'end'}],sourceIds:['unapproved']};
const complete=finishClosingGroup(broken,correction);
assert.equal(complete.script.groups[1].en,correction.en);
assert.deepEqual(complete.script.groups[1].sourceIds,['B']);
assert.deepEqual(complete.script.groups[0],script.groups[0]);
assert(checkEnding(broken.script).blocking);
assert.throws(()=>finishClosingGroup(broken,{...correction,id:'open'}));
assert.throws(()=>finishClosingGroup(broken,{...correction,en:'Not complete…'}));
const words={open:['What','what','Why','wait'].map((word,i)=>({word,start:i*.45})),
 shop:['Borrowing','is','expensive','The','oven','must','wait'].map((word,i)=>({word,start:i*.5}))};
const audio=Object.fromEntries(script.groups.map(({id},i)=>[id,{path:id+'.wav',sampleRate:24000,samples:48000*(i+1)}]));
const index=new Map(),anchors={},sha256='f'.repeat(64);
for(const [id,category] of Object.entries({kitchen:'background',oven:'prop',idle:'character-cutout',surprised:'character-cutout',smile:'character-cutout',worried:'character-cutout'})){
 index.set(id,{id,category,identity:['idle','surprised'].includes(id)?'news-host':'baker',pose:id,alpha:true,width:100,height:100,
  styleFamily:'M-meme-cutout',status:'approved',sha256,path:id+'.png'});
 anchors[id]={left:0,right:100,top:0,bottom:100,anchorX:50,anchorY:100,visibleHeight:100,sha256};
}
const actor=(role,asset,x)=>({role,asset,x,height:.5,ground:.9});
const reason='React to the cost';
const beats=[
 {id:'start',background:'kitchen',meaning:'Question',phrase:'',actors:[actor('host','idle',.25)],
  motion:{template:'signature',actions:[{kind:'pose',role:'host',asset:'surprised',phrase:'What what',wordOffset:1,reason}]}},
 {id:'choice',background:'kitchen',meaning:'Expensive borrowing',phrase:'',actors:[actor('baker','smile',.25)],
  props:[{asset:'oven',x:.58,width:.18,floor:.9}],
  motion:{template:'analogy',actions:[{kind:'pose',role:'baker',asset:'worried',phrase:'expensive',reason},
   {kind:'prop-reveal',prop:0,phrase:'oven',reason}]}}
];
function compile(split){
 const groups=script.groups.map((g,i)=>({id:g.id,beats:[beats[i]]}));
 const scenes=split?groups.map(g=>({id:g.id,groups:[g]})):[{id:'all',groups}];
 const board=buildBoard({scenes},words,audio);
 const base=planTimeline({id:'test',schemaVersion:1,fps:30,size:[1920,1080]},script,board,audio,index);
 return compileMotion(base,board,words,index,anchors,['A','B']).timeline;
}
for(const split of [true,false]){
 const {shots,issues}=shotList(compile(split),script,words,index);
 assert.deepEqual(issues,[]);
 assert.deepEqual(shots[1].intervals.map(i=>[i.at,i.spoken,i.cast[0][1],i.props]),[
  [2,'Borrowing is','smile',[]],[3,'expensive The','worried',[]],[4,'oven must wait','worried',['oven']]]);
}
const plan=compile(true),shop=plan.scenes[1].beats[0];
const cacheDir=fs.mkdtempSync(path.join(os.tmpdir(),'director-v3-'));
const result={hook:{group:'open',quote:'Why wait?'},answer:{group:'shop',quote:'Borrowing is expensive.'},complete:true,note:'Kiểm tra.',issues:[]};
const issue={scene:'shop',beat:'shop-choice',kind:'reaction',message:'Move the worried pose earlier.'};
let calls=0;
const run=review=>reviewBoard({plan,script,words,index,cacheDir,review:prompt=>{calls++;return review(prompt)}});
try{
 const prop=shop.props[0],initial=structuredClone(prop);
 prop.x=.16;prop.width=.08;
 assert.deepEqual(run().issues.map(x=>x.kind),['scale','occlusion']);
 Object.assign(prop,initial);
 shop.motion.actions.push({kind:'card',at:0,sourceId:'A'});
 assert.equal(run().issues[0].kind,'citation');shop.motion.actions.pop();
 assert.equal(calls,0);
 assert.throws(()=>run(()=>({...result,issues:[{...issue,beat:'invented'}]})),/finding/);
 assert.throws(()=>run(()=>({...result,answer:{group:'open',quote:'invented'}})),/quote/);
 assert(run(()=>({...result,answer:null})).scriptBlocked);
 shop.title='A decision';
 assert(run(prompt=>{assert(prompt.includes('worried'));return {...result,issues:[issue]}}).blocking);
 shop.title='New decision';
 assert(!run(()=>result).blocking);
 assert(!run().blocking); // exact cache hit, no reviewer needed
 assert.equal(calls,5);
 // The director of a stage has seen stills of it: labels alone give only advice there.
 shop.motion.template='stage';shop.title='Third decision';
 const wish=run(prompt=>{assert(!prompt.includes('"pictures"'));return {...result,issues:[issue,{...issue,kind:'panel'}]}});
 assert.deepEqual(wish.issues.map(x=>x.advice),[true,undefined]);
 reviewBoard({plan,script,words,index,cacheDir,looks:{oven:{shows:'An oven, door closed'}},review:prompt=>{assert(prompt.includes('"pictures":{"oven":"An oven, door closed"}')&&/Never ask for a picture that is not in the list/.test(prompt));return result}});
}finally{fs.rmSync(cacheDir,{recursive:true,force:true})}

const scenes=script.groups.map(g=>({id:g.id,groups:[{id:g.id}]}));
const options={compile:scenes=>({timeline:scenes}),audit:items=>items[1].fixed?[]:[issue],repair:({affected})=>{
 assert.deepEqual(affected,[scenes[1]]);
 return [{...affected[0],fixed:true}];
}};
const directed=await directScenes(scenes,options);
assert.equal(directed.scenes[0],scenes[0]);
assert(directed.scenes[1].fixed);
await assert.rejects(directScenes(scenes,{...options,repair:()=>[scenes[0]]}),/outside failed scenes/);
let attempts=0;
await assert.rejects(directScenes(scenes,{...options,repair:({affected})=>{attempts++;return affected}}),/Storyboard QA/);
assert.equal(attempts,2);
// Advice gets one correction. What is left goes to the user; a worse or broken correction is dropped.
const advice=message=>({...issue,advice:true,message}),mark=({affected})=>affected.map(s=>({...s,tries:(s.tries??0)+1}));
const follow=async(rounds,compile=options.compile)=>{const told=[];let n=0;const end=await directScenes(scenes,{compile,audit:()=>rounds[n++],repair:x=>{told.push(x.earlier.map(e=>e.message));return mark(x)}});return [n,end.scenes[1].tries??0,end.advice.map(x=>x.message),told]};
assert.deepEqual(await follow([[advice('a')],[]]),[2,1,[],[[]]]);
assert.deepEqual(await follow([[advice('a')],[advice('b')]]),[2,1,['b'],[[]]]);
assert.deepEqual(await follow([[advice('a')],[advice('b'),advice('c')]]),[2,0,['a'],[[]]]);
assert.deepEqual(await follow([[issue],[advice('b')],[advice('c')]]),[3,2,['c'],[[],[issue.message]]]);
assert.deepEqual(await follow([[advice('a')]],items=>{if(items[1].tries)throw Error('broken');return {timeline:items}}),[1,0,['a'],[[],['a']]]);
await assert.rejects(directScenes(scenes,{...options,audit:()=>{throw Error('quota')},repair:()=>assert.fail()}),/quota/);
console.log('PASS closing speech, measured shot timing, occlusion, source IDs, director cache and scoped repair budget');
