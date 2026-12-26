import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {validateStory,validateTheories,validateNewStory,storyReport,storyInstructions,writingInstructions} from './v3-story.mjs';
import {chapters,publicDescription} from './v3-export.mjs';
import {reviewBoard} from './v3-director.mjs';
import {compileMotion} from './v3-motion.mjs';
import {planTimeline} from './core.mjs';
import {buildBoard,validateDraft,PLATFORMS} from './factory-core.mjs';
import {applyRevision} from './v3-revision.mjs';
import {localHost} from './v3-library.mjs';
import {fileDigest} from './public-media.mjs';
import {normalizeTopic} from './research.mjs';

const pack=name=>JSON.parse(fs.readFileSync(new URL('./research-packs/2026-12-10-trump-fed/'+name+'.json',import.meta.url)));
const sample=pack('script');
validateStory(sample,5);
assert.equal(normalizeTopic(pack('research-import').topics[0]).hook,sample.groups[0].en);
assert.throws(()=>validateStory(sample,.75));
assert.throws(()=>validateStory({groups:sample.groups},8));
validateStory({groups:sample.groups});
for(const change of [
 s=>s.phases[2].group='G02',s=>s.phases[0].group='missing',s=>s.phases[3].title='first\n00:02 extra',
 s=>s.payoff.quote='invented',s=>s.decision=s.setup,s=>s.payoff=s.setup,s=>s.role='host',
 s=>s.cues[0].group='missing'
]){
 const bad=structuredClone(sample);
 change(bad.story);
 assert.throws(()=>validateStory(bad));
}
const story={
 role:'owner',goal:'Open a shop',
 phases:['hook','explanation','payoff'].map((kind,i)=>({kind,group:'G'+i,title:kind})),
 setup:{group:'G1',quote:'Free rent'},decision:{group:'G2',quote:'We wait'},payoff:{group:'G2',quote:'Free advice'},
 cues:[{group:'G1',quote:'Free rent',sound:'bell'}]
};
const script={story,groups:["What—WHAT?! Why pay? Alright, let's cure that brain rot.",'Free rent?','We wait. Free advice.'].map((en,i)=>({
 id:'G'+i,en,vi:'Giải thích',sourceIds:['S1'],direction:'Dry'
}))};
validateStory(script,.75);
assert.match(storyInstructions({minutes:.75,humor:'high'}),/hook, explanation, payoff/);
const pilotWriting=writingInstructions({minutes:.75}),longWriting=writingInstructions({minutes:5});
for(const rules of [pilotWriting,longWriting])assert.match(rules,/signature is fixed.*What—WHAT\?!.*Alright, let's cure that brain rot\./);
assert.match(pilotWriting,/10 different versions/);assert.match(pilotWriting,/every 3 seconds/);
assert.match(pilotWriting,/back into the opening puzzle line/);assert.doesNotMatch(longWriting,/replay feels continuous/);
// Every episode stays open: labelled theories on verified clues, and a last question.
for(const rules of [pilotWriting,longWriting]){assert.match(rules,/never hands down a verdict/);assert.match(rules,/Limits of a theory/);assert.match(rules,/open question to the viewer, with a question mark/);assert.doesNotMatch(rules,/only answers it|completes the answer/)}
assert.match(pilotWriting,/one theory, or two/);assert.match(longWriting,/2 to 3 theories/);
assert.match(pilotWriting,/within the first 35 words/);assert.doesNotMatch(longWriting,/within the first 35 words/);
const claims=[{text:'The rent is waived for a year',kind:'fact',sourceIds:['S1']},{text:'Nobody says why',kind:'uncertainty',sourceIds:['S2','S1']},{text:'A rival calls it a trap',kind:'attributed-claim',sourceIds:['S2']}];
const open=()=>({groups:[
 {id:'G0',en:"What—WHAT?! Why pay? Alright, let's cure that brain rot.",sourceIds:['S1']},
 {id:'G1',en:'Free rent? One theory: the street needs lights in the windows. But nobody has said so.',sourceIds:['S1']},
 {id:'G2',en:'We wait. Free advice. So who really pays for a free shop?',sourceIds:['S1']}],
 story:{...story,theories:[{id:'T1',theory:'The street needs open shops',vi:'Con phố cần cửa hàng sáng đèn',group:'G1',quote:'One theory: the street needs lights in the windows.',
  clues:[{claim:'CLAIM-1',group:'G1',vi:'Tiền thuê được miễn'},{claim:'CLAIM-2',group:'G1',vi:'Không ai nói vì sao'}],doubt:{group:'G1',quote:'But nobody has said so.',vi:'Chưa ai xác nhận điều đó'}}]}});
const stays=(change=()=>{},options={claims,minutes:.75})=>{const s=open();change(s,s.story.theories[0]);validateTheories(s,options)};
stays();stays(()=>{},{});validateStory(open(),.75);
for(const [change,message] of [
 [s=>{delete s.story.theories},/1 to 2 theories/],
 [(s,t)=>{s.groups[1].en=s.groups[1].en.replace('One theory: the','The');t.quote='The street needs lights in the windows.'},/must sound like a theory/],
 [(s,t)=>{t.quote='One theory: nobody wrote this.'},/word for word/],
 [(s,t)=>{t.clues.pop()},/2 to 4 different clues/],
 [(s,t)=>{t.clues[1]={...t.clues[0]}},/2 to 4 different clues/],
 [(s,t)=>{t.clues[1].claim='CLAIM-9'},/not in the ledger: CLAIM-9/],
 [(s,t)=>{t.clues[1].claim='CLAIM-3'},/must cite one of its sources: S2/],
 [(s,t)=>{s.groups[1].sourceIds=['S2'];t.clues=['CLAIM-2','CLAIM-3'].map(claim=>({claim,group:'G1',vi:'Manh mối'}))},/kind fact or context/],
 [(s,t)=>{t.doubt={...t.doubt,group:'G0',quote:'Why pay?'}},/follows the theory/],
 [(s,t)=>{t.vi='The street needs shops'},/Vietnamese/],
 [s=>{s.groups[2].en='We wait. Free advice.'},/open question to the viewer/]
])assert.throws(()=>stays(change),message);
stays(s=>{s.groups[2].en='We wait. Free advice.'},{claims,minutes:.75,ending:false});
assert.throws(()=>stays(()=>{},{claims,minutes:8}),/2 to 3 theories/);
// A new script also shows the producer five weighed theories and ten openings, in Vietnamese.
const weighed=()=>({titleVi:'Ai trả tiền cho cửa hàng miễn phí?',story:{...open().story,
 openings:Array.from({length:10},(_,i)=>({line:'Who pays for shop number '+i+'?',vi:'Ai trả tiền cho cửa hàng?',score:9-i/2,reason:'Câu hỏi chưa có lời đáp'})),
 candidates:[[8,8,'T1'],[7,8],[9,6],[5,9],[1,10]].map(([surprise,strength,used=null],i)=>({theory:'Idea number '+(i+1),vi:'Một cách giải thích',claims:['CLAIM-1','CLAIM-2'],surprise,strength,reason:'Hai manh mối khớp nhau',used}))}});
const shown=(change=()=>{})=>{const d=weighed();change(d,d.story.candidates);validateNewStory(d,{claims})};
shown();shown((d,c)=>{c[2].strength=7;delete c[2].used});
for(const [change,message] of [
 [d=>{delete d.titleVi},/Add titleVi beside title/],
 [d=>{d.story.openings[2].vi=''},/Opening 3 needs line/],
 [(d,c)=>{c.pop()},/exactly five theories/],
 [(d,c)=>{c[1].claims=['CLAIM-1','CLAIM-9']},/Candidate 2 names a claim that is not in the ledger: CLAIM-9/],
 [(d,c)=>{c[0].used=null},/Exactly one candidate needs used: T1/],
 [(d,c)=>{c[3].used='T2'},/Candidate 4 needs used: null or the ID of a theory of this episode, not T2/],
 [(d,c)=>{c[2].strength=8},/higher total than a used one: Idea number 3/],
 [(d,c)=>{c[4].reason='One claim already says it'},/every vi and reason of story.openings and story.candidates in Vietnamese/]
])assert.throws(()=>shown(change),message);
const plan={duration:1350,scenes:[
 {from:0,audio:[{id:'G0',from:0,duration:450},{id:'G1',from:450,duration:450}],beats:[{title:'Intro'}]},
 {from:900,audio:[{id:'G2',from:0,duration:450}],beats:[{title:'End'}]}
]};
assert.equal(chapters(plan,story),'00:00 hook\n00:15 explanation\n00:30 payoff\n');
assert.equal(chapters({...plan,duration:1199},story),'');
assert.throws(()=>chapters({...plan,scenes:[plan.scenes[0]]},story));
const words={G0:[{word:'What',start:0},{word:'WHAT',start:.4}],G1:[{word:'Free',start:.5},{word:'rent',start:.8}]};
const shots=script.groups.map(({id},i)=>({
 group:id,scene:i<2?'A':'B',beat:id+'-B',end:(i+1)*15,intervals:[{at:i?i*15:.4,cast:[i?['owner','idle']:['host','surprised']]}],
 framing:[['host',2,6]],panels:[],acting:true,reactions:['owner']
}));
const report=()=>storyReport(plan,script,words,shots);
assert.deepEqual(report().issues,[]);
assert.deepEqual(report().warnings,[]);
assert.equal(report().cues[0].at,15.5);
shots[0].intervals[0].at=1;
assert.equal(report().issues[0].group,'G0');
words.G0.pop();
assert.equal(report().warnings.length,1);
assert.deepEqual(report().issues,[]);
words.G1.push(...words.G1);
assert.equal(report().cues[0].at,null);
shots[2].intervals[0].cast=[['host','idle']];
assert.equal(report().issues[0].scene,'B');
const slides=Array.from({length:4},(_,i)=>({...shots[0],panels:[{}],acting:false,intervals:[{at:i*4}],end:i*4+4}));
assert.equal(storyReport(plan,{},words,slides).warnings.length,2);

const catalog=[{id:'studio'},{id:'host',identity:'news-host'},{id:'owner',identity:'baker'}];
const draft={script,title:'Title',period:'Today',summary:'Summary',description:'Example',thumbnailConcept:'Question',
 sources:['a.org','b.org'].map((domain,i)=>({id:'S'+i,url:'https://'+domain,title:'Test',note:'Example',publisher:domain,observedAt:'2026-01-01',eventDate:'unknown',platform:'News',kind:'reporting'})),
 coverage:PLATFORMS.map(platform=>({platform,status:'unavailable',note:'fixture'})),lessons:[],assets:[],
 scenes:[{id:'SC',groups:script.groups.map(({id},i)=>({id,beats:[{phrase:'',background:'studio',meaning:'Act',
  actors:[i?{role:'owner',asset:'owner'}:{role:'host',asset:'host'}],motion:{template:i?'reaction':'signature',actions:[]}}]}))}]};
validateDraft(draft,catalog);
// Neither half of the signature may be dropped or reworded.
for(const change of [en=>en.replace('What—WHAT?!','Wait, what?!'),en=>en.replace(/Alright, let['’]s cure that brain rot\./,''),en=>en.replace('Alright, let','Okay, let')]){
 const d=structuredClone(draft),g=d.script.groups[0],before=g.en;g.en=change(before);
 assert.notEqual(g.en,before);assert.throws(()=>validateDraft(d,catalog),/signature/);
}
const swap=structuredClone(draft);
swap.scenes[0].groups[1].beats[0].actors[0].role='host';
assert.throws(()=>validateDraft(swap,catalog),/host role/);
// A masked name would be read aloud or shown on screen.
for(const mask of [d=>{d.title='*** Buys a Rocket'},d=>{d.script.groups[1].en+=' Then *** signed it.'},d=>{d.scenes[0].groups[0].beats[0].meaning+=' ***'}]){
 const d=structuredClone(draft);mask(d);assert.throws(()=>validateDraft(d,catalog),/office or role/);
}
// A theory is labelled on screen too, and a revision may not lose it.
const guess=structuredClone(draft),said=open();
guess.script={story:{...said.story,setup:{group:'G1',quote:'Free rent'}},groups:said.groups.map(g=>({...g,vi:'Giải thích',direction:'Dry'}))};
assert.throws(()=>validateDraft(guess,catalog),/SC: Put the word THEORY in a beat title of G1/);
guess.scenes[0].groups[1].beats[0].title='THEORY 1: LIGHTS';validateDraft(guess,catalog);
const edit=(theories,sources=claims)=>applyRevision(guess,{explanation:'Shorter',metadata:{title:'Who pays?'},story:{...guess.script.story,theories}},catalog,sources);
assert.equal(edit(guess.script.story.theories).draft.title,'Who pays?');
assert.match(publicDescription(guess),/^Example\n\n.*labelled as theories, not established facts\.$/s);assert.equal(publicDescription(draft),'Example');
assert.throws(()=>edit(undefined),/needs 1 to 4 theories/);
assert.throws(()=>edit([{...guess.script.story.theories[0],clues:[{claim:'CLAIM-1',group:'G1',vi:'Miễn tiền thuê'},{claim:'CLAIM-7',group:'G1',vi:'Không có thật'}]}]),/not in the ledger/);
// The weighed ideas stay beside a changed story. A theory that tells something else
// is no longer the used one, and an old Vietnamese title never sits under a new title.
const ranked={...guess,titleVi:'Ai trả tiền?',script:{...guess.script,story:{...guess.script.story,openings:weighed().story.openings,candidates:weighed().story.candidates}}};
const retold=(change,metadata)=>applyRevision(ranked,{explanation:'Change',...(metadata&&{metadata}),story:{...guess.script.story,goal:'Keep a shop',...change}},catalog,claims).draft;
const same=retold({});assert.deepEqual([same.titleVi,same.script.story.openings,same.script.story.candidates],[ranked.titleVi,ranked.script.story.openings,ranked.script.story.candidates]);
const turned=retold({theories:[{...guess.script.story.theories[0],theory:'The landlord wants company'}]}).script.story;assert.deepEqual(turned.candidates.map(c=>c.used),Array(5).fill(null));assert.equal(turned.candidates.length,5);
assert.deepEqual(retold({candidates:[]}).script.story.candidates,[]);
assert.equal('titleVi' in retold({},{title:'Who pays?'}),false);assert.equal(retold({},{title:'Who pays?',titleVi:'Ai phải trả?'}).titleVi,'Ai phải trả?');assert.equal(retold({},{summary:'Tóm tắt'}).titleVi,'Ai trả tiền?');
const patch={explanation:'Change motif',groups:[{id:'G2',en:'We wait. Free coffee.'}],visualGroups:[draft.scenes[0].groups[2]]};
assert.throws(()=>applyRevision(draft,patch,catalog),/excerpt/);
const revised=applyRevision(draft,{...patch,story:{...story,payoff:{group:'G2',quote:'Free coffee'}}},catalog);
assert.equal(revised.draft.script.story.payoff.quote,'Free coffee');
assert.equal(draft.script.story.payoff.quote,'Free advice');

// Exercise the production compiler and review entry point with measured-style clip offsets.
const index=new Map(),anchors={};
for(const [id,identity,pose] of [['studio',null,null],['host','news-host','idle'],['wow','news-host','surprised'],['owner','baker','idle'],['happy','baker','happy']]){
 const sha256='b'.repeat(64);
 index.set(id,{id,identity,pose,category:identity?'character-cutout':'background',status:'approved',width:100,height:100,alpha:true,
  sha256,styleFamily:'M-meme-cutout',path:'assets/'+id+'.png'});
 anchors[id]={left:0,top:0,right:100,bottom:100,anchorX:50,anchorY:100,visibleHeight:100,sha256};
}
const clips={},spoken={};
const groups=script.groups.map(({id,en},i)=>{
 clips[id]={sampleRate:24000,samples:48000,path:id+'.wav'};
 spoken[id]=en.replace('—',' ').split(' ').map((word,k)=>({word,start:k*.15}));
 const role=i?'owner':'host';
 return {id,beats:[{id:'B1',phrase:'',meaning:'action',background:'studio',actors:[{role,asset:role,x:.5,ground:.9,height:.5}],
  motion:{template:i?'reaction':'signature',actions:[{kind:'pose',role,asset:i?'happy':'wow',phrase:['What What','rent','wait'][i],wordOffset:i?0:1,reason:'React to the offer'}]}}]};
});
const board=buildBoard({scenes:[{id:'SC1',groups}]},spoken,clips);
const base=planTimeline({schemaVersion:1,id:'test',fps:30,size:[1920,1080]},script,board,clips,index);
const {timeline}=compileMotion(base,board,spoken,index,anchors);
const root=fs.mkdtempSync(path.join(os.tmpdir(),'v3-host-'));
try{
 const review=prompt=>{
  assert(prompt.includes('Free advice'));
  return {complete:true,hook:{group:'G0',quote:'Why pay?'},answer:{group:'G2',quote:'We wait.'},note:'Đã kiểm tra.',issues:[]};
 };
 const result=reviewBoard({plan:timeline,script,words:spoken,index,cacheDir:root,review});
 assert.equal(result.blocking,false);
 assert.deepEqual(result.story.phases.map(x=>x.from),[0,60,120]);
 assert.equal(result.story.cues[0].at,2);
 // An open episode is judged by its open question; a theory told as a fact is reported.
 const flagged=reviewBoard({plan:timeline,script:{...script,story:{...story,theories:open().story.theories}},words:spoken,index,cacheDir:root,review:prompt=>{
  assert.match(prompt,/leaves its question open on purpose/);
  return {complete:true,hook:{group:'G0',quote:'Why pay?'},answer:{group:'G2',quote:'We wait.'},note:'Đã kiểm tra.',issues:[],overstated:[{group:'G1',quote:'Free rent?',message:'Nên nói là giả thuyết.'},{group:'G1',quote:'Not in the script',message:'Bỏ qua.'}]};
 }});
 assert.equal(flagged.blocking,false);assert.deepEqual(flagged.story.warnings.at(-1),{at:2,message:'Câu này nghe như khẳng định: “Free rent?” Nên nói là giả thuyết.'});
 const missing=structuredClone(timeline);
 missing.scenes[0].beats[2].actors=[];
 const blocked=reviewBoard({plan:missing,script,words:spoken,index,cacheDir:root,review:()=>assert.fail()});
 assert.equal(blocked.blocking,true);
 assert.equal(blocked.issues[0].group,'G2');
 fs.mkdirSync(path.join(root,'studio'));fs.mkdirSync(path.join(root,'assets'));
 assert.deepEqual(localHost(root,[]),[]);
 const file=path.join(root,'assets/pose.png');
 fs.writeFileSync(file,Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aQ7sAAAAASUVORK5CYII=','base64'));
 const pose={id:'original',category:'character-cutout',status:'approved',alpha:true,identity:'news-host',pose:'idle',
  path:'assets/pose.png',width:1,height:1,sha256:fileDigest(file),styleFamily:'M-meme-cutout'};
 const write=a=>fs.writeFileSync(path.join(root,'studio/news-host.local.json'),JSON.stringify({assets:[a]}));
 write(pose);
 assert.deepEqual(localHost(root,[]),[pose]);
 assert.deepEqual(localHost(root,[pose]),[]);
 assert.throws(()=>localHost(root,[{...pose,id:'other',sha256:'b'.repeat(64)}]),/Conflicting/);
 for(const a of [{status:'review-candidate'},{identity:'other'},{path:'../pose.png'},{width:2},{sha256:'a'.repeat(64)}]){
  write({...pose,...a});assert.throws(()=>localHost(root,[]));
 }
}finally{fs.rmSync(root,{recursive:true,force:true})}
console.log('PASS story phases, signature timing, character continuity, callbacks, cues, measured chapters and pinned Host registry');
