import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {validateStory,validateTheories,validateNewStory,validateReward,validateTurns,validateThumbnail,brakes,brakeLimit,settleTheories,theoryBrief,storyReport,storyInstructions,writingInstructions} from './v3-story.mjs';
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
// The theories are settled before the script. It says where each is told and in which
// words; the idea, its clues and its reasoning stay the ones the producer reads.
const settled={found:['The street needs open shops','B','C','D','E'].map((theory,i)=>({name:'Tên ý',theory,vi:'Con phố cần cửa hàng sáng đèn',clues:['CLAIM-1','CLAIM-2','CLAIM-3'].map(claim=>({claim,vi:'Dữ kiện '+claim.at(-1)})),why:'Suy luận '+(i+1),doubt:'Chưa ai xác nhận',sign:'Sẽ thấy đèn sáng',surprise:9-i,strength:8}))};
const written=(change=()=>{})=>{const s=open().story;s.theories=[{id:'T1',from:'C1',group:'G1',quote:s.theories[0].quote,clues:[{claim:'CLAIM-1',group:'G1'},{claim:'CLAIM-2',group:'G1'}],doubt:s.theories[0].doubt,theory:'Something the writer made up'}];change(s.theories);return s};
const filled=settleTheories(written(),settled,.75);
assert.deepEqual(filled.theories,[{id:'T1',group:'G1',quote:open().story.theories[0].quote,clues:[{claim:'CLAIM-1',group:'G1',vi:'Dữ kiện 1'},{claim:'CLAIM-2',group:'G1',vi:'Dữ kiện 2'}],doubt:open().story.theories[0].doubt,theory:'The street needs open shops',vi:'Con phố cần cửa hàng sáng đèn'}]);
assert.deepEqual(filled.candidates.map(c=>[c.why,c.claims.length,c.used]),[['Suy luận 1',3,'T1'],['Suy luận 2',3,null],['Suy luận 3',3,null],['Suy luận 4',3,null],['Suy luận 5',3,null]]);
validateTheories({...open(),story:filled},{claims,minutes:.75});
const second={id:'T2',from:'C2',group:'G1',quote:'x',clues:[{claim:'CLAIM-1',group:'G1'}]};
for(const [change,message,list=settled,minutes=.75] of [
 [t=>{t.pop()},/names in from the settled theory/],[t=>{delete t[0].from},/names in from/],[t=>{t[0].from='C6'},/C1 to C5/],[t=>{t.push({...t[0],id:'T2'})},/each at most once/],
 [t=>{t[0].from='C2'},/from the top of the list without a gap: C1$/],[t=>{t[0].clues[0].claim='CLAIM-8'},/T1 may use only the clues of C1: CLAIM-1, CLAIM-2, CLAIM-3/],
 [()=>{},/Tell 2 to 3 of the settled theories/,settled,5],[t=>{t.push(second)},/T1 must speak every clue of C1/,settled,5],
 [()=>{},/Tell exactly 2 of the settled theories/,{...settled,chosen:2}]
])assert.throws(()=>settleTheories(written(change),list,minutes),message);
assert.match(theoryBrief({minutes:12},settled),/Tell the first 2 to 4 of them: C1, C2 or more of the list without a gap.*Speak every clue of each theory you tell/s);
assert.match(theoryBrief({minutes:.75},{...settled,chosen:1}),/The producer chose C1\. Tell exactly this one.*Speak at least two of the clues/s);
for(const rules of [pilotWriting,longWriting])assert.doesNotMatch(rules,/candidates|five theories/);
// A new script also shows the producer ten openings, in Vietnamese.
const weighed=()=>({titleVi:'Ai trả tiền cho cửa hàng miễn phí?',story:{...open().story,
 openings:Array.from({length:10},(_,i)=>({line:'Who pays for shop number '+i+'?',vi:'Ai trả tiền cho cửa hàng?',score:9-i/2,reason:'Câu hỏi chưa có lời đáp'})),
 candidates:[[8,8,'T1'],[7,8],[9,6],[5,9],[1,10]].map(([surprise,strength,used=null],i)=>({theory:'Idea number '+(i+1),vi:'Một cách giải thích',claims:['CLAIM-1','CLAIM-2'],surprise,strength,reason:'Hai manh mối khớp nhau',used}))}});
const shown=(change=()=>{})=>{const d=weighed();change(d);validateNewStory(d)};
shown();
for(const [change,message] of [
 [d=>{delete d.titleVi},/Add titleVi beside title/],
 [d=>{d.story.openings[2].vi=''},/Opening 3 needs line/],
 [d=>{d.story.openings[4].reason='Nobody knows'},/every vi and reason of story.openings in Vietnamese/]
])assert.throws(()=>shown(change),message);
// What keeps a viewer: a real loss early, a price and an answer at the end.
const paid=()=>{const s=open(),vi='Mất cả tiệm';s.groups[0].en+=' Miss it and the shop is gone.';s.groups[2].en='We wait. It costs a season. Free advice. My bet is the lights. So who really pays for a free shop?';
 Object.assign(s.story,{stakes:{group:'G0',quote:'Miss it and the shop is gone.',vi},price:{group:'G2',quote:'It costs a season.',vi},answer:{group:'G2',quote:'My bet is the lights.',vi}});return s};
validateReward(paid());
for(const [change,message] of [
 [s=>{delete s.story.stakes},/story\.stakes must quote/],
 [s=>{s.story.stakes={...s.story.price}},/early/],
 [s=>{s.story.answer.quote='We wait.'},/as a judgement/],
 [s=>{s.story.answer={...s.story.answer,group:'G1',quote:'One theory: the street needs lights in the windows.'}},/story\.answer belongs in the payoff/],
 [s=>{s.story.price.vi='A season'},/./]
])assert.throws(()=>{const s=paid();change(s);validateReward(s)},message);
// Something new goes wrong again and again; two and a half minutes without it are too many.
const eventful=()=>{const kinds=['hook','conflict','setup','explanation','escalation','twist','payoff','outro'],groups=kinds.map((_,i)=>({id:'G'+i,en:'Trouble number '+i+' arrives. '+'word '.repeat(120)}));
 return {groups,story:{phases:kinds.map((kind,i)=>({kind,group:'G'+i,title:kind})),turns:[2,4,5].map(i=>({group:'G'+i,quote:'Trouble number '+i+' arrives.',vi:'Thêm một rắc rối'}))}}};
validateTurns(eventful(),15);validateTurns({groups:[],story:{}},.75);
for(const [change,message] of [
 [s=>{delete s.story.turns},/Add story\.turns/],
 [s=>{s.story.turns.splice(1,1);s.groups[3].en+='word '.repeat(60)},/Nothing goes wrong for \d+ words before G5/],
 [s=>{s.story.turns[0].group='G3';s.story.turns[0].quote='Trouble number 3 arrives.'},/words before G3|no later than the setup/],
 [s=>{s.story.turns[1].quote='Trouble number 9 arrives.'},/word for word/],
 [s=>{s.story.turns.push({group:'G6',quote:'Trouble number 6 arrives.',vi:'Thêm một rắc rối'})},/before the payoff/],
 [s=>{s.story.turns.splice(1)},/before the payoff phase/]
])assert.throws(()=>{const s=eventful();change(s);validateTurns(s,15)},message);
assert.match(longWriting,/every one to two minutes something new goes wrong/);assert.doesNotMatch(pilotWriting,/every one to two minutes/);
const face={title:'Who pays for a free shop?',thumbnail:{text:'LOST HER SHOP',vi:'Mất tiệm',sceneVi:'Chủ tiệm nhìn cửa cuốn sập xuống'}};validateThumbnail(face);
for(const [text,message] of [['WHO SAYS NO?',/not only ask/],['FREE SHOP',/repeats the title/],['GONE',/use 2 to 4/],['SHE LOST HER ONLY SHOP',/use 2 to 4/]])assert.throws(()=>validateThumbnail({...face,thumbnail:{...face.thumbnail,text}}),message);
assert.deepEqual(brakes([{id:'G1',en:"According to Reuters, rents fell. The shop is empty. We don't know why. AFP reported on it. She says goodbye."}]).map(b=>b.sentence),['According to Reuters, rents fell.',"We don't know why.",'AFP reported on it.']);
assert.deepEqual([.75,15].map(m=>brakeLimit(m*167)),[2,13]);
for(const rules of [pilotWriting,longWriting]){assert.match(rules,/something that hurts/);assert.match(rules,/which theory the clues fit best/);assert.match(rules,/Never drop who said it when it is an accusation/);assert.match(rules,/It never only asks/)}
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
assert.match(publicDescription(guess),/^Example\n\n.*labelled as theories, not established facts\.$/s);assert.equal(publicDescription(draft),'Example\n\nSources:\n- b.org: Test https://b.org');
// Sources that the narration uses are listed for the viewer, in the room YouTube gives.
const listed={...draft,script:{...draft.script,groups:[{id:'G1',sourceIds:['A','B']}]},sources:[{id:'A',publisher:'Paper',title:'A <b> title',url:'https://a.example/1'},{id:'C',publisher:'Unused',title:'x',url:'https://c.example'},...Array.from({length:40},(_,i)=>({id:'B',publisher:'Agency '+i,title:'t'.repeat(200),url:'https://b.example/'+i}))]};
assert.match(publicDescription(listed),/Sources:\n- Paper: A b title https:\/\/a\.example\/1\n- Agency 0/);assert.doesNotMatch(publicDescription(listed),/Unused/);assert.ok(publicDescription(listed).length<2700);
assert.throws(()=>edit(undefined),/needs 1 to 4 theories/);
assert.throws(()=>edit([{...guess.script.story.theories[0],clues:[{claim:'CLAIM-1',group:'G1',vi:'Miễn tiền thuê'},{claim:'CLAIM-7',group:'G1',vi:'Không có thật'}]}]),/not in the ledger/);
// The weighed ideas stay beside a changed story. A theory that tells something else
// is no longer the used one, and an old Vietnamese title never sits under a new title.
const ranked={...guess,titleVi:'Ai trả tiền?',script:{...guess.script,story:{...guess.script.story,openings:weighed().story.openings,candidates:weighed().story.candidates}}};
const retold=(change,metadata)=>applyRevision(ranked,{explanation:'Change',...(metadata&&{metadata}),story:{...guess.script.story,goal:'Keep a shop',...change}},catalog,claims).draft;
const same=retold({});assert.deepEqual([same.titleVi,same.script.story.openings,same.script.story.candidates],[ranked.titleVi,ranked.script.story.openings,ranked.script.story.candidates]);
const turned=retold({theories:[{...guess.script.story.theories[0],theory:'The landlord wants company'}]}).script.story;assert.deepEqual(turned.candidates.map(c=>c.used),Array(5).fill(null));assert.equal(turned.candidates.length,5);
assert.deepEqual(retold({candidates:[]}).script.story.candidates,[]);
// A revision that names an idea again keeps the reasoning it does not repeat.
const reasoned={...ranked,script:{...ranked.script,story:{...ranked.script.story,candidates:ranked.script.story.candidates.map(c=>({...c,why:'Vì sao'}))}}};
const renamed=applyRevision(reasoned,{explanation:'Change',story:{...guess.script.story,candidates:[{theory:'Idea number 1',vi:'Câu mới',used:'T1'},{theory:'Another idea',vi:'Ý khác'}]}},catalog,claims).draft.script.story.candidates;
assert.deepEqual(renamed.map(c=>[c.vi,c.why]),[['Câu mới','Vì sao'],['Ý khác',undefined]]);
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
