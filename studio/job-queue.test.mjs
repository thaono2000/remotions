import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {jobQueue} from './job-queue.mjs';
import {acquireWorker,runningWorkers} from './v3-worker-lock.mjs';

const setup=()=>{
 const s={started:[],outside:[],short:null};
 s.queue=jobQueue({launch:j=>{if(j.broken)throw Error('cannot start');j.status='running';s.started.push(j.id)},occupied:l=>s.outside.includes(l),problem:j=>j.lane==='making'?s.short:null});
 s.job=(id,lane='making',episode=id,more={})=>({id,lane,episode,status:'queued',...more});
 s.end=j=>{j.status='completed';s.queue.ended(j);s.queue.next()};
 return s;
};
test('A script is written beside an episode that is being made',()=>{
 const s=setup();s.queue.add(s.job('a'));s.queue.add(s.job('b','writing'));assert.deepEqual(s.started,['a','b']);
});
test('Heavy jobs run one after another, in the order they were asked for',()=>{
 const s=setup(),a=s.job('a'),b=s.job('b'),c=s.job('c');for(const j of [a,b,c])s.queue.add(j);
 assert.deepEqual(s.started,['a']);s.end(a);assert.deepEqual(s.started,['a','b']);s.end(b);assert.deepEqual(s.started,['a','b','c']);
});
test('One episode has one job at a time, in both lanes and in the line',()=>{
 const s=setup();s.queue.add(s.job('a'));s.queue.add(s.job('b'));
 assert.throws(()=>s.queue.add(s.job('x','writing','a')),/đang chạy/);assert.throws(()=>s.queue.add(s.job('y','writing','b')),/chờ tới lượt/);
});
test('A job in line can be removed, one that runs cannot',()=>{
 const s=setup(),a=s.job('a');s.queue.add(a);s.queue.add(s.job('b'));assert.throws(()=>s.queue.remove('a'),/không còn trong hàng chờ/);
 s.queue.remove('b');s.end(a);assert.deepEqual(s.started,['a']);assert.equal(s.queue.busy('b'),false);
});
test('A lack of memory is said at once in an empty lane and waited for in line',()=>{
 const s=setup();s.short='RAM';assert.throws(()=>s.queue.add(s.job('a')),/RAM/);assert.equal(s.queue.busy('a'),false);
 s.short=null;const b=s.job('b'),c=s.job('c');s.queue.add(b);s.queue.add(c);s.short='RAM';s.end(b);
 assert.deepEqual(s.started,['b']);assert.equal(c.waiting,'RAM');s.short=null;s.queue.next();assert.deepEqual(s.started,['b','c']);assert.equal(c.waiting,null);
});
test('A job from the command line keeps its lane',()=>{
 const s=setup();s.outside=['making'];s.queue.add(s.job('a'));assert.deepEqual(s.started,[]);
 s.outside=[];s.queue.next();assert.deepEqual(s.started,['a']);
});
test('A job that cannot start does not hold up the line',()=>{
 const s=setup(),a=s.job('a'),b=s.job('b','making','b',{broken:true});s.queue.add(a);s.queue.add(b);s.queue.add(s.job('c'));
 s.end(a);assert.equal(b.status,'failed');s.queue.next();assert.deepEqual(s.started,['a','c']);
});
test('A job that waits for a time lets others pass and starts when it has come',()=>{
 let now=1000;const started=[],q=jobQueue({launch:j=>started.push(j.id),occupied:()=>false,problem:()=>null,now:()=>now}),b={id:'b',lane:'making',episode:'b'};
 q.add({id:'a',lane:'making',episode:'a',after:5000,waiting:'later'});assert.deepEqual(started,[]);assert.ok(q.busy('a'));
 q.add(b);assert.deepEqual(started,['b']);q.ended(b);q.next();assert.deepEqual(started,['b']);now=5000;q.next();assert.deepEqual(started,['b','a']);
});
test('With another account nobody waits for the old allowance',()=>{
 const s=setup();s.queue.add(s.job('a','making','a',{after:Date.now()+1e6}));assert.deepEqual(s.started,[]);s.queue.hurry();assert.deepEqual(s.started,['a']);
});
test('Without waiting a taken lane is refused',()=>{const s=setup();s.queue.add(s.job('a'));assert.throws(()=>s.queue.add(s.job('b'),{wait:false}),/Another local job/)});
test('Each lane has its own lock on disk',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'lanes-'));fs.mkdirSync(path.join(root,'studio'));
 try{
  const make=acquireWorker(root,'AUTO-A','resume'),write=acquireWorker(root,'AUTO-B','start','writing');
  assert.deepEqual(runningWorkers(root).map(w=>[w.lane,w.id]),[['making','AUTO-A'],['writing','AUTO-B']]);
  assert.throws(()=>acquireWorker(root,'AUTO-C','resume'),/running/);assert.throws(()=>acquireWorker(root,'AUTO-C','start','other'),/Unknown lane/);
  make();write();assert.deepEqual(runningWorkers(root),[]);
 }finally{fs.rmSync(root,{recursive:true})}
});
