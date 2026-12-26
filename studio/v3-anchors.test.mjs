import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {scriptWords,captionWords,unnumbered,theoryLabel,buildBoard,respellAnchors} from './factory-core.mjs';
import {directScenes} from './v3-director.mjs';
import {phraseFrame} from './v3-motion.mjs';

const studio=path.dirname(fileURLToPath(import.meta.url));
const heard=text=>text.split(' ').map((word,i)=>({word:' '+word,start:i,end:i+.8,probability:.9}));
const said=words=>words.map(w=>w.word.trim()).join(' ');

test('the script spelling is used at the measured time',()=>{
 const words=scriptWords('A licence takes at least fifteen days, the US says.',heard('A license takes at least 15 days, the U.S. says.'));
 assert.equal(said(words),'A licence takes at least fifteen days, the US says.');
 assert.deepEqual(words.map(w=>w.start),[0,1,2,3,4,5,6,7,8,9]);
 assert.equal(phraseFrame('at least fifteen days',words,0,600),90);
 const split=scriptWords('It costs twenty five dollars',heard('It costs 25 dollars'));
 assert.equal(said(split),'It costs twenty five dollars');assert.ok(split[2].start===2&&split[3].start>2&&split[3].end<=2.8001);
});
test('missing or clearly different speech stays as heard',()=>{
 assert.equal(said(scriptWords('One two three four five',heard('One two five'))),'One two five');
 const other='completely different words were spoken here by the narrator today';
 assert.equal(said(scriptWords('Start alpha beta gamma delta end',heard('Start '+other+' end'))),'Start '+other+' end');
});
test('all missing anchors are reported together',()=>{
 const group=(id,phrase)=>({id,beats:[{phrase:''},{phrase}]}),words=heard('one two three'),audio={samples:24000*4};
 const d={scenes:[{id:'SC01',groups:[group('G01','nowhere')]},{id:'SC02',groups:[group('G02','two three')]},{id:'SC03',groups:[group('G03','absent')]}]};
 assert.throws(()=>buildBoard(d,{G01:words,G02:words,G03:words},{G01:audio,G02:audio,G03:audio}),/SC01 G01: .*nowhere \| SC03 G03: .*absent/);
});
test('only the scenes named by an error are rewritten',async()=>{
 const scene=(id,ok)=>({id,ok,groups:[{id:'G'+id,beats:[]}]}),asked=[];
 const result=await directScenes([scene('SC01',true),scene('SC02',false),scene('SC03',true)],{
  compile:s=>{const bad=s.filter(x=>!x.ok).map(x=>x.id);if(bad.length)throw Object.assign(Error('static'),{scenes:bad});return {timeline:s}},
  audit:()=>[],repair:({affected})=>{asked.push(affected.map(s=>s.id));return affected.map(s=>({...s,ok:true}))}
 });
 assert.deepEqual(asked,[['SC02']]);assert.ok(result.scenes.every(s=>s.ok));
});

// A stand-in for Whisper that skips a sentence in the full recording and finds
// it when that part is played alone.
const python=path.join(studio,'.venv/bin/python');
const ready=fs.existsSync(python)&&spawnSync(python,['-c','import numpy']).status===0;
for(const silent of [false,true])test(silent?'a silent gap is not listened to again':'a skipped sentence is found by listening again',{skip:!ready},()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rs-align-')),fake=path.join(dir,'fake'),episode=path.join(dir,'episode');
 for(const p of [fake,path.join(episode,'audio'),path.join(episode,'factory')])fs.mkdirSync(p,{recursive:true});
 fs.writeFileSync(path.join(fake,'whisper.py'),`
import numpy as np
__version__ = "fake"
def load_audio(p):
    a = np.full(16000*10, .1, dtype=np.float32)
    ${silent?'a[16000*2:16000*7] = 0':'pass'}
    return a
class Model:
    def transcribe(self, audio, **k):
        w = lambda t, s: {"word": " "+t, "start": s, "end": s+.4, "probability": .9}
        full = [w("Start", 1.0), w("now", 1.6), w("end", 7.5)]
        clip = [w("the", .5), w("missing", 1.5), w("part", 2.5), w("end", 5.6)]
        return {"segments": [{"words": full if isinstance(audio, str) else clip}]}
def load_model(*a, **k):
    return Model()
`);
 fs.writeFileSync(path.join(episode,'script.json'),JSON.stringify({groups:[{id:'G01',en:'Start now the missing part end'}]}));
 fs.writeFileSync(path.join(episode,'audio/G01.wav'),'x');fs.writeFileSync(path.join(dir,'model'),'x');
 const out=path.join(dir,'out.json'),run=()=>spawnSync(python,[path.join(studio,'factory-align.py'),episode,path.join(dir,'model'),out],{encoding:'utf8',env:{...process.env,PYTHONPATH:fake}});
 for(let i=0;i<2;i++){
  const r=run();assert.equal(r.status,0,r.stderr);
  const words=JSON.parse(fs.readFileSync(out,'utf8')).G01;
  assert.equal(said(words),silent?'Start now end':'Start now the missing part end');
  assert.ok(words.every((w,k)=>!k||w.start>=words[k-1].start));
 }
 fs.rmSync(dir,{recursive:true,force:true});
});
test('anchors quoting a misheard word move to the script word at that time',()=>{
 const was=heard('Why Titan rules and is it law'),words=scriptWords('Why tighten rules and is it law',was);
 const beat=(phrase,actions=[])=>({phrase,motion:{actions}}),scenes=[{id:'SC01',groups:[{id:'G01',beats:[beat(''),beat('Why Titan rules',[{kind:'pose',phrase:'Titan rules'},{kind:'flow-map',phrase:'',items:[{phrase:'is it law'}]}]),beat('never spoken')]}]}];
 const beats=respellAnchors(scenes,{G01:words},{G01:was})[0].groups[0].beats;
 assert.deepEqual(beats.map(b=>b.phrase),['','Why tighten rules','never spoken']);
 assert.equal(beats[1].motion.actions[0].phrase,'tighten rules');assert.equal(beats[1].motion.actions[1].items[0].phrase,'is it law');
});
test('a subtitle shows the script as it is written, at the time it was heard',()=>{
 const timed=(...list)=>list.map((word,i)=>({word,start:i,end:i+.8})),en='What—WHAT?! Meet Dana, our made-up mom — so, a theory: maybe not.';
 const words=captionWords(en,timed(' What?',' What?',' Meet',' Dana,',' our',' made','-up',' mom.',' So,',' a',' theory.',' Maybe',' not.'));
 assert.equal(words.map(w=>w.word).join('').trim(),en);
 // One written word takes the time of all its spoken parts, and a dash takes none.
 assert.deepEqual([words[0],words[4],words[5]],[{word:' What—WHAT?!',start:0,end:1.8},{word:' made-up',start:5,end:6.8},{word:' mom —',start:7,end:7.8}]);
 const other=timed(' Something',' else',' was',' said');assert.equal(captionWords(en,other),other);
});
test('an only theory carries no number',()=>{
 const one=[{id:'T1'}],two=[{id:'T1'},{id:'T2'}],scenes=title=>[{id:'SC01',groups:[{id:'G01',beats:[{id:'B01',title,motion:{actions:[{kind:'title',text:title},{kind:'tag',text:title}]}}]}]}];
 assert.deepEqual([theoryLabel(one,one[0]),theoryLabel(two,two[1])],['THEORY','THEORY 2']);
 const [beat]=unnumbered(scenes('THEORY 1: THE LOCK'),one)[0].groups[0].beats;assert.deepEqual([beat.title,beat.motion.actions.map(a=>a.text)],['THEORY: THE LOCK',['THEORY: THE LOCK','THEORY 1: THE LOCK']]);
 assert.deepEqual(unnumbered(scenes('THEORY 1'),two),scenes('THEORY 1'));assert.deepEqual(unnumbered(scenes('THE LOCK'),undefined),scenes('THE LOCK'));
});
