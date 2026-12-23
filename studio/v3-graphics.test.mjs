import assert from 'node:assert/strict';
import {buildBoard} from './factory-core.mjs';
import {planTimeline} from './core.mjs';
import {compileMotion} from './v3-motion.mjs';
import {shotList} from './v3-director.mjs';
import {sceneKey} from './v3-cache.mjs';
import {panelItemState,panelSize,barText} from '../packages/example/src/studio-v3/motion.mjs';

const sha256='a'.repeat(64),index=new Map(),anchors={};
for(const id of ['studio','idle','surprised']){
 index.set(id,{id,category:id==='studio'?'background':'character-cutout',identity:'news-host',pose:id,
  alpha:true,width:100,height:100,styleFamily:'M-meme-cutout',status:'approved',sha256,path:id+'.png'});
 anchors[id]={left:0,right:100,top:0,bottom:100,anchorX:50,anchorY:100,visibleHeight:100,sha256};
}
const words={open:[{word:'What',start:0},{word:'changed',start:1}],
 body:['Compare','loans','and','new','cards','with','savings','today'].map((word,i)=>({word,start:i}))};
const script={groups:Object.entries(words).map(([id,list])=>({
 id,en:list.map(w=>w.word).join(' ')+'.',vi:'So sánh.',direction:'Explain',sourceIds:['S1']
}))};
const audio={open:{path:'open.wav',samples:48000,sampleRate:24000},body:{path:'body.wav',samples:192000,sampleRate:24000}};
const flow={kind:'flow-map',heading:'Borrowing costs',sourceId:'S1',phrase:'',seconds:.6,reason:'Compare financing options',
 items:[{label:'Loans',detail:'New offers',phrase:'loans'},{label:'Cards',detail:'Variable rates',phrase:'new cards',wordOffset:1},
  {label:'Savings',detail:'Deposit rates',phrase:'savings'}]};
const host={role:'host',asset:'idle',x:.22,height:.45,ground:.9};
function compile(action,template='flow',actor=host){
 const beats=[
  {id:'start',background:'studio',meaning:'Question',phrase:'',actors:[host],motion:{template:'signature',
   actions:[{kind:'pose',role:'host',asset:'surprised',phrase:'changed',reason:'React to news'}]}},
  {id:'compare',background:'studio',meaning:'Show effects',phrase:'',actors:[actor],
   motion:{template,cutReason:'Open room for the new panel',actions:[action]}}
 ];
 const scenes=script.groups.map((g,i)=>({id:g.id,groups:[{id:g.id,beats:[beats[i]]}]}));
 const board=buildBoard({scenes},words,audio);
 const base=planTimeline({id:'test',schemaVersion:1,fps:30,size:[1920,1080]},script,board,audio,index);
 return compileMotion(base,board,words,index,anchors,['S1','S2']);
}
const {timeline,report}=compile(flow);
const panel=t=>t.scenes[1].beats[0].motion.actions[0];
const map=panel(timeline);
assert.deepEqual(map.items.map(i=>i.at),[30,120,180]);
assert.equal(report.beats[1].meaningfulMotionFrames,72);
assert.equal(report.beats[1].maxIdleFrames,72);
assert.equal(map.x*1920+panelSize(map.kind).width<=1920,true);
assert.deepEqual(panelItemState(map,1,119),{amount:0,active:false});
assert.equal(panelItemState(map,0,119).active,true);
assert.equal(panelItemState(map,0,120).active,false);
assert.deepEqual(panelItemState(map,1,138),{amount:1,active:true});
assert.equal(panelItemState(map,1,129).amount,.875);
assert.equal(panelItemState(map,1,119).amount,0); // Seek backwards.
const qa=t=>shotList(t,script,words,index);
assert.deepEqual(qa(timeline).issues,[]);
assert.deepEqual(qa(timeline).shots[1].intervals.map(i=>[i.at,i.focus]),[
 [2,undefined],[3,['Loans']],[6,['Cards']],[8,['Savings']]]);
assert.deepEqual(qa(timeline).shots[1].panels[0].items.map(i=>i.at),[3,6,8]);
assert.equal(qa(compile({...flow,sourceId:'S2'}).timeline).issues[0].kind,'citation');
assert.throws(()=>compile({...flow,sourceId:'unknown'}),/source/);
assert.throws(()=>compile(flow,'flow',{...host,x:.65}),/obscures actor/);
assert.throws(()=>compile({...flow,items:flow.items.toReversed()}),/ordered/);
assert.throws(()=>compile({...flow,phrase:'new'}),/ordered/);
assert.throws(()=>compile({...flow,x:.6}),/panel x/);
// A long reveal is shortened so the last item keeps 0.8s to be read.
assert.equal(panel(compile({...flow,seconds:1.5}).timeline).frames,36);
assert.throws(()=>compile({...flow,items:[flow.items[0],{...flow.items[2],phrase:'today'}]}),/readable hold/);
assert.throws(()=>compile({...flow,items:flow.items.map(({phrase,...rest})=>rest)}),/exact spoken phrase/);
const changed=structuredClone(flow);
changed.items[1].wordOffset=0;
const key=t=>sceneKey(t.scenes[1],t,.5,'engine');
assert.notEqual(key(timeline),key(compile(changed).timeline));
const bars={...flow,kind:'data-bars',unit:'Accounts',items:[
 {label:'Loans',value:10,display:'10',countUp:true,phrase:'loans'},
 {label:'Cards',value:20,display:'20',phrase:'cards'}]};
const chart=panel(compile(bars,'data').timeline);
assert.equal(barText(chart.items[0],.5),'5');
assert.equal(barText(chart.items[0],1),'10');
assert.equal(barText({display:'3.75–4.00%'},.1),'3.75–4.00%');
assert.throws(()=>compile({...bars,items:[{...bars.items[0],display:'10%'},bars.items[1]]},'data'),/integer/);
const events=panel(compile({...flow,kind:'timeline-steps'},'timeline').timeline);
assert.equal(panelItemState(events,2,179).amount,0);
const legacy={...bars,seconds:2,items:bars.items.map(({label,value,display})=>({label,value,display}))};
const untimed=panel(compile(legacy,'data').timeline);
assert.equal(panelItemState(untimed,1,60).amount,1);
assert.equal(panelItemState(untimed,1,1).amount,0);
assert.throws(()=>compile({...bars,items:[bars.items[0],legacy.items[1]]},'data'),/exact spoken phrase/);
console.log('PASS speech-timed SVG flows, chart and timeline cues, holds, citations, occlusion and cache identity');
