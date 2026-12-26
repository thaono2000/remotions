import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {scriptKey,scriptApproved,approveScript,scriptReview,checkTheories,withOwnTheories,noteTheories} from './v3-script-review.mjs';

const claims=[{text:'Donors hope a long hold makes families feel invested in the company.',kind:'context',sourceIds:['S1']},{text:'The shares stay locked for five years.',kind:'fact',sourceIds:['S1']}];
const draft=(theory='The lock keeps families on the side of the company')=>({title:'Why lock a gift?',assets:[{id:'box'}],script:{
 story:{theories:[{id:'T1',theory,vi:'Cái khóa giữ các gia đình đứng về phía công ty',group:'G02',quote:'So, a theory: maybe the lock is the point.'}],candidates:[{theory:'The date was chosen first'}]},
 groups:[{id:'G01',en:'What—WHAT?! A gift with a lock?',vi:'Quà mà lại khóa?',direction:'Dry'},{id:'G02',en:'It opens in five years. Donors hope waiting makes families care. So, a theory: maybe the lock is the point. Nobody says so.',vi:'Năm năm nữa mới mở.',direction:'Dry'}]}});
const sandbox=async fn=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'script-review-'));try{return await fn(dir)}finally{fs.rmSync(dir,{recursive:true,force:true})}};
// A second reader with prepared answers; an Error stands for a failed call.
const reader=(...answers)=>{const calls=[];return {calls,ask:async(name,prompt)=>{calls.push({name,prompt});const next=answers.shift();if(next instanceof Error)throw next;return {repeats:next}}}};
const repeat={id:'T1',of:'CLAIM-1',quote:'families feel invested in the company',vi:'Nguồn đã nói đúng ý này'};

test('an approval holds for the words, not for the delivery or the pictures',()=>sandbox(async f=>{
 const d=draft(),key=scriptKey(d),other=change=>{const x=draft();change(x);return scriptKey(x)},request={scriptApproval:true};
 assert.equal(other(x=>{x.script.groups[0].direction='Slower';x.assets=[]}),key);
 for(const change of [x=>{x.title='Another'},x=>{x.script.groups[1].vi='Khác'},x=>{x.script.groups[1].en+=' Why?'}])assert.notEqual(other(change),key);
 assert.equal(scriptReview(f,{},d),null,'an older episode never waits here');assert.equal(scriptReview(f,request,null),null);
 assert.throws(()=>approveScript(f,d,other(x=>{x.title='Another'})),/Kịch bản đã thay đổi/);assert.equal(scriptApproved(f,d),false);
 approveScript(f,d,key,new Date(0));assert.equal(scriptApproved(f,d),true);
 const view=scriptReview(f,request,d);assert.deepEqual([view.key,view.approved,view.at,view.pictures],[key,true,'1970-01-01T00:00:00.000Z',1]);
 d.script.groups[0].en+=' Really?';assert.equal(scriptApproved(f,d),false);assert.deepEqual([scriptReview(f,request,d).approved,scriptReview(f,request,d).at],[false,null]);
}));
test('a theory counts as repeated only with the exact words of its source',()=>sandbox(async work=>{
 const {script}=draft(),first=reader([repeat]);assert.deepEqual(await checkTheories(script,claims,{ask:first.ask,work}),[repeat]);
 const [{prompt}]=first.calls;assert.match(prompt,/"before":"It opens in five years\. Donors hope waiting makes families care\."/);assert.doesNotMatch(prompt,/The date was chosen first/);assert.match(prompt,/"id":"CLAIM-2","text":"The shares/);
 const second=reader();assert.deepEqual(await checkTheories(script,claims,{ask:second.ask,work}),[repeat]);assert.equal(second.calls.length,0,'the same script is not read twice');
}));
test('a wrong quote is corrected once; without a usable answer the script goes on unchecked',async()=>{
 const wrong={...repeat,quote:'families love the company'},heard={...repeat,of:'before',quote:'Waiting makes families care'},{script}=draft();
 const read=(...answers)=>sandbox(async work=>{const r=reader(...answers);return [await checkTheories(script,claims,{ask:r.ask,work}),r.calls]});
 const [fixed,calls]=await read([wrong],[heard]);assert.deepEqual(fixed,[heard]);assert.equal(calls[1].name,calls[0].name+'-repair');assert.match(calls[1].prompt,/exact words of CLAIM-1/);
 for(const answers of [[[wrong],[wrong]],[[{...repeat,id:'T9'}],[{...repeat,vi:'Same idea'}]],[Error('allowance used up')]])assert.equal((await read(...answers))[0],null);
 // An answer that could not be used is not kept, so a later run reads again.
 await sandbox(async work=>{assert.equal(await checkTheories(script,claims,{ask:reader(Error('offline')).ask,work}),null);assert.deepEqual(await checkTheories(script,claims,{ask:reader([]).ask,work}),[])});
});
test('a script goes back while a theory of the episode only repeats a source, twice at most',async()=>{
 const run=(...answers)=>sandbox(async work=>{
  const notes=[],result=await withOwnTheories(draft(),{claims,work,ask:reader(...answers).ask,again:async(_,note,round)=>{notes.push(note);return draft('A bolder idea, attempt '+round)}});
  return [result.script.story.theories[0].theory,notes];
 });
 assert.deepEqual(await run([]),[draft().script.story.theories[0].theory,[]]);
 const [once,notes]=await run([repeat],[]);assert.equal(once,'A bolder idea, attempt 1');assert.equal(notes.length,1);assert.match(notes[0],/"id":"T1","of":"CLAIM-1".*change the words, not the idea/);
 const [twice,all]=await run([repeat],[repeat],[repeat]);assert.equal(twice,'A bolder idea, attempt 2');assert.equal(all.length,2);
 // A new version that fails its own checks must not cost the script that passed.
 await sandbox(async work=>{const d=draft();assert.equal(await withOwnTheories(d,{claims,work,ask:reader([repeat]).ask,again:async()=>{throw Error('Writing outline: too long')}}),d)});
});
test('what is left of the check is shown only beside the script it was made for',()=>sandbox(async f=>{
 const d=draft(),request={scriptApproval:true},{ask}=reader([repeat]);await noteTheories(f,d,claims,{ask,work:path.join(f,'writing')});
 assert.deepEqual(scriptReview(f,request,d).repeats,[repeat]);
 // The allowance runs out during the next comparison.
 const failing={ask:reader(new Error('used up')).ask,work:path.join(f,'other')};await noteTheories(f,d,claims,failing);assert.deepEqual(scriptReview(f,request,d).repeats,[repeat]);
 d.script.groups[1].vi='Bản khác';assert.equal(scriptReview(f,request,d).repeats,null);
 await noteTheories(f,d,claims,{...failing,ask:reader(new Error('used up')).ask});assert.equal(scriptReview(f,request,d).repeats,null,'nothing was ever found in these words');
}));
