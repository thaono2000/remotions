import test from 'node:test';
import assert from 'node:assert/strict';
import {pictureList} from './factory.mjs';

test('the order in which pictures finish does not change the repair key',()=>{
 const quay={id:'bg_quay',sha256:'1'},yard={id:'bg_yard',sha256:'2'},map=(...a)=>new Map(a.map(x=>[x.id,x]));
 assert.deepEqual(pictureList(map(quay,yard)),pictureList(map(yard,quay)));
 assert.notDeepEqual(pictureList(map(quay,yard)),pictureList(map(quay,{...yard,sha256:'3'})));
});
