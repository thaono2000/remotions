import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {addSceneWork,sceneShot,sceneWork} from './scene-work.mjs';

function episode(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'scene-work-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const put=(name,at,value={})=>{const p=path.join(dir,'factory',name);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(value));fs.utimesSync(p,at,at)};
 const look=(name,at,folder,frames)=>{put(name,at,{images:frames.map(n=>({path:path.join(dir,'factory/acting',folder,n+'.jpg')}))});for(const n of frames)put('acting/'+folder+'/'+n+'.jpg',at)};
 return {dir,put,look};
}
const view=more=>({stage:'DIRECTOR_QA',active:true,started:new Date(1000000).toISOString(),scenes:['SC01','SC02','SC03','SC04','SC05'].map(id=>({id})),...more});

test('The board shows which scenes are directed, under way, looked at and still to do',t=>{
 const {dir,put,look}=episode(t);
 put('checkpoints/acting-SC01.json',900);put('checkpoints/look-room.json',900);
 look('acting/review-SC01-1-input.json',890,'stills-1',[4,120,300]);
 put('acting/acting-SC02-fix-2-input.json',1010);
 look('acting/review-SC03-1-input.json',1020,'stills-2',[8]);
 put('acting/acting-SC04-input.json',500); // From a run that stopped.
 const v=addSceneWork(view(),dir);
 assert.deepEqual(v.scenes.map(s=>s.work),['made','directing','checking','tried',undefined]);
 assert.equal(v.scenes[1].fix,2);
 assert.deepEqual(v.progress,{percent:20,label:'Đã đạo diễn 1/5 cảnh · đang làm SC02, SC03'});
 assert.equal(path.basename(sceneShot(dir,'SC01')),'120.jpg');assert.equal(sceneShot(dir,'SC02'),null);
 // Nothing is under way in an episode that has stopped.
 assert.deepEqual(addSceneWork(view({active:false}),dir).scenes.map(s=>s.work),['made','tried','tried','tried',undefined]);
});
test('Frames that a later scene drew over are not shown for the earlier one',t=>{
 const {dir,look}=episode(t);
 look('acting/review-SC01-1-input.json',500,'stills-1',[4]);look('acting/review-SC02-1-input.json',600,'stills-1',[9]);
 assert.equal(sceneShot(dir,'SC01'),null);assert.equal(path.basename(sceneShot(dir,'SC02')),'9.jpg');
 assert.equal(sceneWork(dir).SC01.shot,null);
});
test('A reviewed episode keeps its own pictures, and one without its review starts over',t=>{
 const {dir,put}=episode(t);put('checkpoints/acting-SC01.json',900);
 assert.equal(addSceneWork(view({review:'x'}),dir).scenes[0].work,undefined);
 assert.equal(addSceneWork(view({stage:'REVIEW_READY',active:false}),dir).scenes[0].work,undefined);
 // A script written again makes the scenes of the older one worthless.
 assert.equal(addSceneWork(view({stage:'SCRIPT_READY',active:false}),dir).scenes[0].work,undefined);
 assert.equal(addSceneWork(view({stage:'BLOCKED',active:false,stages:[{stage:'WRITING'},{stage:'BLOCKED'}]}),dir).scenes[0].work,undefined);
 put('script-approval.json',950);assert.equal(addSceneWork(view(),dir).scenes[0].work,undefined);
 put('script-approval.json',850);assert.equal(addSceneWork(view(),dir).scenes[0].work,'made');
});
