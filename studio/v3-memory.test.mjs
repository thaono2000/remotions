import test from 'node:test';
import assert from 'node:assert/strict';
import {heavyJobs,memoryNeed,memoryProblem,memoryState} from './v3-memory.mjs';

const ok={free:70,pressure:1,swap:6,disk:40};
test('A job starts when memory is free and nothing heavy runs',()=>{
 assert.equal(memoryProblem(50,ok,[]),null);
 assert.equal(memoryProblem(50,{...ok,swap:23},[]),null,'old swap alone does not block');
 assert.equal(memoryProblem(50,null,[]),null,'a computer that reports nothing is not blocked');
});
test('A job waits for another heavy job and says which',()=>assert.match(memoryProblem(20,ok,['ComfyUI']),/ComfyUI/));
test('A job waits when memory, swap or disk is short',()=>{
 assert.match(memoryProblem(45,{...ok,free:30},[]),/RAM trống 30%, cần ít nhất 45%/);
 assert.match(memoryProblem(20,{...ok,pressure:2},[]),/macOS/);
 assert.match(memoryProblem(20,{...ok,free:40,swap:23},[]),/swap đã dùng 23 GB/);
 assert.match(memoryProblem(20,{...ok,disk:7.9},[]),/chỉ còn 7 GB/);
});
test('Only heavy jobs need memory',()=>{
 assert.equal(memoryNeed(['/x/studio/factory.mjs','start'],{imageProvider:'comfyui'}),null,'a new episode stops at its script');
 for(const c of ['write-start','write-resume','write-revise'])assert.equal(memoryNeed(['/x/studio/factory.mjs',c],{imageProvider:'comfyui'}),null,'a script needs no memory');
 assert.equal(memoryNeed(['/x/studio/factory.mjs','approve-script'],{imageProvider:'comfyui'}),50);
 assert.equal(memoryNeed(['/x/studio/factory.mjs','resume'],{imageProvider:'gpt'}),45);
 assert.equal(memoryNeed(['/x/studio/factory.mjs','produce'],{}),null);
 assert.equal(memoryNeed(['/x/studio/cli.mjs','voice'],{}),50);
 assert.equal(memoryNeed(['/x/studio/cli.mjs','new'],{}),null);
 assert.equal(memoryNeed(['/x/studio/cli.mjs','approve'],{}),null);
 assert.equal(memoryProblem(null,{...ok,free:1},['ComfyUI']),null);
});
test('Heavy jobs are recognised in the process list, without the dashboard or a shell',()=>{
 assert.deepEqual(heavyJobs(['.venv/bin/python main.py --listen 127.0.0.1 --port 8188','/usr/bin/node /x/studio/factory.mjs resume AUTO-1','/x/studio/.venv/bin/python fix.py'].join('\n')),['ComfyUI','V3 Factory','thu giọng Ryan']);
 assert.deepEqual(heavyJobs('node studio/factory.mjs approve-script AUTO-1 key'),['V3 Factory']);
 assert.deepEqual(heavyJobs(['node studio/app.mjs','/bin/zsh -c node studio/factory.mjs resume A','node /x/studio/v3-prefetch.mjs {}','node /x/studio/factory.mjs start AUTO-1 {}','node /x/studio/factory.mjs write-resume AUTO-1','/Applications/Google Chrome'].join('\n')),[]);
});
test('macOS reports its memory',{skip:process.platform!=='darwin'},()=>{const s=memoryState();assert.ok(s.free>=0&&s.free<=100&&s.disk>0)});
