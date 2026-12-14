import assert from 'node:assert/strict';
import {summarizePixelMotion,affectedScenes,previewRepairTargets,replaceAffectedScenes,qaFailure} from './v3-qa.mjs';
const slideshow=summarizePixelMotion([0,...Array(180).fill(0)]);
assert.equal(slideshow.blocking,true);
const animated=summarizePixelMotion([0,...Array.from({length:180},(_,i)=>i%3===0?4:0)]);
assert.equal(animated.blocking,false);
assert.ok(animated.activeFraction>.2);

const scenes=['first','middle','last'].map((id,i)=>({id,from:i*180,duration:180,groups:[{id:'G'+i}]}));
const plan={scenes};
const report=motion=>({motion,freezes:[],black:[],silences:[],blocking:motion.blocking});
const quiet=Array(18).fill(0);
const busy=[4,4,4,4,...Array(14).fill(0)];
const slow=[4,4,...Array(16).fill(0)];
const samples=[0,...busy,...slow,...busy];
// Entire clip below 20%, no six-second region below 8%.
for(const settings of [{},{scenes}]){
 const motion=summarizePixelMotion(samples,settings);
 assert.ok(motion.blocking);
 assert.equal(motion.lowActivityWindows,0);
 assert.deepEqual(affectedScenes(plan,report(motion)),['middle']);
 assert.deepEqual(previewRepairTargets(plan,report(motion),0),['middle']);
 assert.deepEqual(previewRepairTargets(plan,report(motion),1),[]);
 assert.deepEqual(previewRepairTargets(plan,{...report(motion),silences:[{duration:4}]},0),[]);
 assert.match(qaFailure(plan,report(motion)),/low pixel activity.*middle/);
 const repaired=replaceAffectedScenes(scenes,[{...scenes[1],revised:true}],affectedScenes(plan,report(motion)));
 assert.equal(repaired[0],scenes[0]);
 assert.ok(repaired[1].revised);
 assert.equal(repaired[2],scenes[2]);
}
const allQuiet=report(summarizePixelMotion([0,...quiet,...quiet,...quiet],{scenes}));
assert.deepEqual(affectedScenes(plan,allQuiet),['first','middle','last']);
assert.deepEqual(affectedScenes(plan,{...allQuiet,freezes:[0],black:[{start:12,duration:2}]}),['first','middle','last']);
const tail=summarizePixelMotion([0,...busy,...Array(5).fill(0)]);
assert.deepEqual(affectedScenes(plan,report(tail)),['middle']);
const mixed=summarizePixelMotion([0,...Array(18).fill(4),...quiet,...quiet],{scenes});
assert.equal(mixed.blocking,false);
assert.deepEqual(affectedScenes(plan,report(mixed)),[]);
assert.deepEqual(affectedScenes(plan,{...report(mixed),black:[{start:2,duration:.75}]}),[]);
assert.equal(summarizePixelMotion([0,0]).minWindowActivity,null);
assert.throws(()=>summarizePixelMotion(samples,{fps:0}),/sampling window/);
console.log('PASS pixel QA, scene selection, short tails and targeted repair');
