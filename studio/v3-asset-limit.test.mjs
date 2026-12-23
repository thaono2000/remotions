import test from 'node:test';
import assert from 'node:assert/strict';
import {validatePlan,maximumNewAssets,minimumSettings} from './factory-core.mjs';

const req={minutes:.75};
const draft=(count,motion)=>({summary:'Tóm tắt nội dung',script:{groups:[{id:'G01',en:'word '.repeat(110).trim(),vi:'Dự luật đang chờ ký'}]},...(count===undefined?{}:{assets:Array.from({length:count},(_,i)=>({id:'new-'+i}))}),scenes:[{groups:[{id:'G01',beats:[...'abcdefghi'].map(background=>({background,...(motion?{motion}:{})}))}]}]});
const failure=d=>{try{validatePlan(d,req)}catch(e){return e}};

test('the image limit grows with length and always leaves room for the required places',()=>{
 for(const [minutes,limit] of [[.75,8],[1,8],[1.5,11],[2,11],[3,14],[5,20],[8,20],[20,20]])assert.equal(maximumNewAssets(minutes),limit);
 for(const minutes of [.75,5,8,12,15,20])assert.ok(minimumSettings(minutes)<=maximumNewAssets(minutes));
});
test('a draft over the limit is told how many to drop and how',()=>{
 assert.throws(()=>validatePlan(draft(19),req),/requests 19 new images; the limit is 8\. Remove at least 11 .*catalog artwork.*one new background in several beats.*minor props, extra characters/);
 assert.throws(()=>validatePlan(draft(9),req),/limit is 8/);
 assert.ok(validatePlan(draft(9),{minutes:5}));
});
test('a draft at the limit, or without new images, is accepted',()=>{
 for(const count of [8,0,undefined])assert.ok(validatePlan(draft(count),req));
});
test('the image limit is a hard error, reported before the advisory pacing check',()=>{
 const still={template:'narration',actions:[]};
 assert.equal(failure(draft(8,still)).advisory,true);
 const e=failure(draft(9,still));
 assert.match(e.message,/limit is 8/);assert.ok(!e.advisory);
});
