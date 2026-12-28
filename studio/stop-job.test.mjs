import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {stopTree} from './stop-job.mjs';

const alive=pid=>{try{process.kill(pid,0);return true}catch{return false}};
// A job whose worker waits for a program, as the Factory does; the program and a
// detached helper refuse the polite signal.
const stubborn="process.on('SIGTERM',()=>{});console.log(process.pid);setInterval(()=>{},1000)";
const worker="const c=require('child_process');console.log(process.pid);c.spawn(process.execPath,['-e',"+JSON.stringify(stubborn)+"],{stdio:'inherit',detached:true});c.spawnSync(process.execPath,['-e',"+JSON.stringify(stubborn)+"],{stdio:'inherit'})";
async function start(t){
 const child=spawn(process.execPath,['-e','/* AUTO-TEST */'+worker],{stdio:['ignore','pipe','inherit']});let said='';
 child.stdout.on('data',x=>{said+=x});const pids=()=>said.trim().split('\n').filter(Boolean).map(Number);
 t.after(()=>{for(const p of [child.pid,...pids()])try{process.kill(p,'SIGKILL')}catch{}});
 for(let i=0;i<200&&pids().length<3;i++)await new Promise(r=>setTimeout(r,25));
 assert.equal(pids().length,3);return {child,pids:pids()};
}
test('Stopping a job ends every program that it started',async t=>{
 const {child,pids}=await start(t),bystander=spawn(process.execPath,['-e','setInterval(()=>{},1000)']),closed=once(child,'close');t.after(()=>bystander.kill('SIGKILL'));
 assert.equal(await stopTree(child.pid,c=>c.includes('AUTO-TEST'),{patience:400}),true);await closed;
 for(const p of pids)assert.equal(alive(p),false);assert.equal(alive(bystander.pid),true);
 assert.equal(await stopTree(child.pid,()=>true),false);
});
test('A program that is not the job is left alone',async t=>{
 const {child,pids}=await start(t);await assert.rejects(stopTree(child.pid,c=>c.includes('AUTO-OTHER')),/không phải/);for(const p of pids)assert.equal(alive(p),true);
});
