import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {LOUDNESS} from './v3-render.mjs';

const RATE=24000,SECONDS=12;
// Quiet speech-like bursts with one much louder syllable in each of them.
function voice(){
 const b=Buffer.alloc(RATE*SECONDS*2);
 for(let i=0;i<RATE*SECONDS;i++){
  const t=i/RATE,part=t%1,on=part<.8?1:0,loud=part>.4&&part<.43?6:1;
  b.writeInt16LE(Math.round(on*loud*.13*32767*Math.sin(2*Math.PI*180*t)*(.6+.4*Math.sin(2*Math.PI*4*t))),i*2);
 }
 return b;
}
const ffmpeg=(args,input)=>{const r=spawnSync('ffmpeg',['-hide_banner','-nostats','-y',...args],{input,maxBuffer:64*1024*1024});assert.equal(r.status,0,r.stderr.toString().slice(-400));return r};
const raw=['-f','s16le','-ar',String(RATE),'-ac','1'];
const measure=file=>{const log=ffmpeg(['-i',file,'-af','ebur128=peak=true','-f','null','-']).stderr.toString().split('Summary:').at(-1);return {loud:Number(/I:\s+(-?[\d.]+) LUFS/.exec(log)[1]),peak:Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(log)[1])}};

test('the voice gets louder, never clips and keeps its length and timing',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'v3-loudness-'));
 try{
  const pcm=voice(),plain=path.join(dir,'plain.m4a'),lifted=path.join(dir,'lifted.m4a');
  ffmpeg([...raw,'-i','-','-c:a','aac','-b:a','128k',plain],pcm);
  ffmpeg([...raw,'-i','-','-af',LOUDNESS,'-c:a','aac','-b:a','128k',lifted],pcm);
  const before=measure(plain),after=measure(lifted);
  assert.ok(after.loud-before.loud>6,'only '+(after.loud-before.loud).toFixed(1)+' LU louder');
  assert.ok(after.peak<=-1.5,'true peak '+after.peak);
  const out=ffmpeg([...raw,'-i','-','-af',LOUDNESS,'-f','s16le','-'],pcm).stdout;
  assert.equal(out.length,pcm.length);
  // The first sound after a silence starts on the same sample.
  const start=b=>{for(let i=Math.round(RATE*2.95);;i++)if(Math.abs(b.readInt16LE(i*2))>1500)return i};
  assert.ok(Math.abs(start(out)-start(pcm))<=RATE*.004,'moved by '+(start(out)-start(pcm))+' samples');
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
