import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {validateDraft,validatePlan,stagePlaces,maximumNewAssets} from './factory-core.mjs';
import {staged,pictureRules,withPlans} from './v3-plans.mjs';
import {writeByChapters} from './v3-chapters.mjs';
import {applyRevision} from './v3-revision.mjs';
import {finishClosingGroup} from './v3-director.mjs';
import {writingInstructions} from './v3-story.mjs';

const sha='a'.repeat(64),cutout=(id,identity,pose)=>({id,category:'character-cutout',identity,pose,styleFamily:'M-meme-cutout',width:1024,height:1536,alpha:true,path:id+'.png',sha256:sha,status:'approved'});
const place=id=>({id,category:'background',styleFamily:'P-painterly-environment',width:1672,height:941,alpha:false,path:id+'.png',sha256:sha,status:'approved'}),thing=id=>({id,category:'prop',width:400,height:400,alpha:true,path:id+'.png',sha256:sha,status:'approved'});
const rooms=['bg_1','bg_2','bg_3','bg_4','bg_5'],catalog=[cutout('host_idle','news-host','idle'),cutout('host_surprised','news-host','surprised'),cutout('nora_idle','nora','idle'),cutout('nora_worried','nora','worried'),cutout('nora_glad','nora','relieved'),...rooms.map(place),thing('box')];
const source=(id,url)=>({id,platform:'News',kind:'reporting',publisher:id,url,title:'Report',eventDate:'2026-12-01',observedAt:'2026-12-02T00:00:00Z',note:'Fixture',verification:{status:'corroborated'}});
const evidence={sources:[source('N1','https://a.example/x'),source('N2','https://b.example/x')],claims:[{text:'A fact',kind:'fact',sourceIds:['N1']},{text:'A date',kind:'fact',sourceIds:['N1','N2']}],lessons:[],coverage:['Google','YouTube','X','TikTok','Truth Social','Reddit','News'].map(p=>({platform:p,status:p==='News'?'indexed':'unavailable',note:'Fixture'}))};
const cast=[{role:'host',assets:['host_idle','host_surprised']},{role:'nora',assets:['nora_idle','nora_worried','nora_glad']}];
const theory=(group,quote,doubt)=>({id:'T1',theory:'The paper matters',vi:'Giấy tờ quan trọng',group,quote,clues:['CLAIM-1','CLAIM-2'].map(claim=>({claim,group,vi:'Manh mối thứ nhất'})),doubt:{group,quote:doubt,vi:'Điều này chưa khớp'}});

// ---- a short episode ----
const short=()=>({title:'Fixture',period:'2026',summary:'Bản tóm tắt để duyệt',description:'Fixture',thumbnailConcept:'Box',...evidence,assets:[],
 script:{story:{role:'nora',goal:'send a box',phases:[['hook','G01'],['explanation','G02'],['payoff','G03']].map(([kind,group])=>({kind,group,title:'Part'})),setup:{group:'G02',quote:'the paper needs a suitcase'},decision:{group:'G03',quote:'Nora keeps the box'},payoff:{group:'G03',quote:'the suitcase was the cargo'},theories:[theory('G02','maybe the paper is the cargo','nobody has shown it')],cues:[]},
  groups:[['G01',"What—WHAT?! Who signs for one box? Alright, let's cure that brain rot."],['G02','See, the paper needs a suitcase, and maybe the paper is the cargo, but nobody has shown it.'],['G03','So Nora keeps the box, because the suitcase was the cargo. Who signs next?']].map(([id,en])=>({id,en,vi:'Lời đọc tiếng Việt',direction:'Calm',sourceIds:['N1']}))},
 scenes:[{id:'SC01',groups:['G01'],backgrounds:['bg_1'],cast,props:['box'],staging:'Nora stares at a box'},{id:'SC02',groups:['G02','G03'],backgrounds:['bg_2'],cast,props:['box'],staging:'The box stays'}]});
const req={minutes:.75,humor:'balanced',keyword:'Fixture'},draft=change=>{const d=short();change?.(d);return validatePlan(validateDraft(withPlans(d),catalog),req,catalog)};
test('a planned episode passes the checks of the script before any beat exists',()=>{
 const d=draft();assert.deepEqual(d.plans.map(p=>p.id),['SC01','SC02']);assert.equal(d.scenes[0].groups[0].beats[0].motion.template,'signature');
 // The label of a theory and the roles are kept for the checks of the script.
 assert.deepEqual(d.scenes[1].groups.map(g=>g.beats[0].title),['THEORY','']);assert.deepEqual(d.scenes[1].groups[0].beats[0].actors.map(a=>a.role),['host','nora']);
 assert.throws(()=>draft(d=>{d.scenes[1].backgrounds=['bg_1']}),/at least 2 different backgrounds/);
 assert.throws(()=>draft(d=>{d.scenes[0].cast=[{role:'host',assets:['host_idle']}]}),/idle and the surprised pose/);
 assert.throws(()=>draft(d=>{for(const s of d.scenes)s.cast=[cast[0],{role:'nora',assets:['nora_idle','nora_worried']}]}),/three different poses of nora; the scenes use 2/);
 assert.throws(()=>draft(d=>{d.scenes[1].cast=[cast[0]]}),/Show nora in the scene of G02/);
 assert.throws(()=>draft(d=>{d.scenes[1].props=['bg_3']}),/must be objects/);
 assert.throws(()=>draft(d=>{d.scenes[0].groups=[{id:'G01',beats:[]}]}),/planned form/);
});
test('the writer is told how to plan for a stage, and an unknown mode is refused',()=>{
 for(const minutes of [.75,5,8,12,15,20]){const rules=pictureRules({minutes});assert.ok(rules.includes('at least '+stagePlaces(minutes)+' different')&&rules.includes('At most '+maximumNewAssets(minutes)));assert.ok(stagePlaces(minutes)<=8)}
 assert.match(writingInstructions(req),/one beat title in that group is THEORY, or THEORY 1/);assert.doesNotMatch(writingInstructions(req,true),/beat title/);assert.match(writingInstructions(req,true),/sentences that can be acted out/);
 assert.equal(staged({}),true);assert.equal(staged({directing:'cuts'}),false);assert.throws(()=>staged({directing:'film'}),/stage or cuts/);
});
test('a wish about a scene becomes a note for its director; the script stays',()=>{
 const d=draft(),{draft:next,changed}=applyRevision(d,{explanation:'Box',scenes:[{id:'SC02',note:'Put the stamp on earlier',props:[]}]},catalog,evidence.claims);
 assert.deepEqual(next.plans[1].notes,['Put the stamp on earlier']);assert.deepEqual(next.plans[1].props,[]);assert.deepEqual(changed.visualGroups,['G02','G03']);assert.deepEqual(next.script,d.script);assert.deepEqual(next.plans[0],d.plans[0]);
 // New words need no new beats: they are directed again on the new recording.
 const spoken=applyRevision(d,{explanation:'Shorter',groups:[{id:'G01',en:"What—WHAT?! Who signs for a box? Alright, let's cure that brain rot."}]},catalog,evidence.claims);assert.deepEqual(spoken.changed.groups,['G01']);
 assert.throws(()=>applyRevision(d,{explanation:'x',visualGroups:[{id:'G01',beats:[]}]},catalog,evidence.claims),/Unexpected revision field/);assert.throws(()=>applyRevision(d,{explanation:'x',scenes:[{id:'SC09',note:'x'}]},catalog,evidence.claims),/Unknown or duplicate scene/);
 // A picture may be drawn after another reference; a pose keeps its person.
 const drawn=draft(d=>{d.assets=[{id:'case_open',category:'prop',referenceId:'box',prompt:'A case, open'},{id:'case_shut',category:'prop',referenceId:'case_open',prompt:'A case, shut'},{id:'nora_calls',category:'character-cutout',identity:'nora',pose:'calls',styleFamily:'M-meme-cutout',referenceId:'nora_idle',prompt:'Nora calls'}];d.scenes[0].props=['box','case_open','case_shut'];d.scenes[0].cast=[cast[0],{role:'nora',assets:[...cast[1].assets,'nora_calls']}]}),swap=(id,referenceId)=>applyRevision(drawn,{explanation:'x',assets:[{id,referenceId}]},catalog,evidence.claims).draft.assets.find(a=>a.id===id);
 assert.deepEqual(swap('case_shut','box'),{...drawn.assets[1],referenceId:'box'});assert.equal(swap('nora_calls','nora_glad').referenceId,'nora_glad');
 assert.throws(()=>swap('case_open','case_shut'),/Missing actual reference/);assert.throws(()=>swap('case_shut','nowhere'),/Missing actual reference/);assert.throws(()=>swap('nora_calls','host_idle'),/same person/);assert.throws(()=>swap('case_shut','case_open'),/actual corrected prompt/);
 const open={...d,script:{...d.script,groups:d.script.groups.map(g=>g.id==='G03'?{...g,en:g.en.replace(' Who signs next?',' and')}:g)}};
 assert.equal(finishClosingGroup(open,{id:'G03',en:d.script.groups[2].en,vi:'Lời kết'}).script.groups[2].en,d.script.groups[2].en);
});

// ---- a long episode ----
const phases=['hook','conflict','setup','explanation','escalation','twist','payoff','outro'],ids=phases.map((_,i)=>'G0'+(i+1)),opening='Who signs for one small box?';
const quotes={stakes:{group:'G02',quote:'she loses the shop if the box is late',vi:'Trễ là mất tiệm'},price:{group:'G07',quote:'it costs her the last customer',vi:'Cái giá là người khách cuối'},answer:{group:'G08',quote:'my bet is on the paper',vi:'Tờ giấy là lời giải hợp nhất'},setup:{group:'G02',quote:'the paper needs its own suitcase'},decision:{group:'G07',quote:'Nora keeps the box at home'},payoff:{group:'G08',quote:'the suitcase was the cargo all along'}};
const theories=[{...theory('G04','maybe the paper is the real cargo','nobody has shown that paper'),from:'C1'},{...theory('G05','what if the clerk gains from waiting','the clerk is paid the same'),id:'T2',from:'C2'}];
const settled={found:Array.from({length:5},(_,i)=>({name:'Tên ý',theory:'Idea number '+(i+1),vi:'Một cách giải thích',clues:['CLAIM-1','CLAIM-2'].map(claim=>({claim,vi:'Manh mối thứ nhất'})),why:'Hai manh mối khớp nhau',doubt:'Chưa khớp',sign:'Sẽ thấy',surprise:9-i,strength:8}))};
const outline=()=>({title:'Fixture',titleVi:'Ai ký cho cái hộp?',period:'2026',summary:'Bản tóm tắt để duyệt',description:'Fixture',thumbnailConcept:'Box',thumbnail:{text:'SHE LOST IT',vi:'Cô ấy mất rồi',sceneVi:'Nora nhìn cửa tiệm đóng lại'},
 story:{role:'nora',goal:'send a box',phases:phases.map((kind,i)=>({kind,group:ids[i],title:'Part '+(i+1)})),...quotes,turns:['G03','G05'].map(id=>({group:id,quote:'Then clerk number four of '+id+' walks slowly over',vi:'Lại thêm một người chặn đường'})),theories,cues:[],openings:Array.from({length:10},(_,i)=>({line:i?'Other line '+i:opening,vi:'Ai ký tên đây?',score:9-i/2,reason:'Lý do'}))},
 groups:ids.map((id,i)=>({id,words:i<3?90:106,job:'One job',facts:['A fact'],sourceIds:['N1'],handoff:'Next'})),
 assets:[{id:'bg_unused',category:'background',referenceId:'bg_1',prompt:'An empty hall'},{id:'box_open',category:'prop',referenceId:'box',prompt:'The same box, open'}],
 scenes:ids.map((id,i)=>({id:'SC0'+(i+1),groups:[id],backgrounds:[rooms[i%5]],cast,props:i?['box','box_open']:['box'],staging:'A room'}))});
const narration=id=>[id==='G01'?`What—WHAT?! ${opening} Alright, let's cure that brain rot.`:'',...Array.from({length:6},(_,k)=>`Then clerk number ${['one','two','three','four','five','six'][k]} of ${id} walks slowly over and quietly opens another heavy drawer.`),...Object.values(quotes).filter(q=>q.group===id).map(q=>'In the end '+q.quote+'.'),...theories.filter(t=>t.group===id).flatMap(t=>['Still '+t.quote+'.','Yet '+t.doubt.quote+'.']),id==='G08'?'So who signs for the next box?':''].filter(Boolean).join(' ');
test('a long episode is planned and written without beats, and orders only pictures it uses',async()=>{
 const work=fs.mkdtempSync(path.join(os.tmpdir(),'plans-')),calls=[];
 const ask=async(name,prompt)=>{calls.push([name,prompt]);
  if(name==='outline')return outline();
  if(name==='viewer')return {guess:'A shop owner loses a shop',faults:[]};
  if(name.startsWith('narration'))return {groups:/^Write the narration of groups ([^.]*) only/m.exec(prompt)[1].split(', ').map(id=>({id,en:narration(id),vi:'Lời đọc tiếng Việt',direction:'Calm',sourceIds:['N1']}))};
  assert.equal(name,'edit');return {groups:[],story:{cues:[]}}};
 try{
  const long={...req,minutes:5},d=await writeByChapters({req:long,evidence,settled,catalog,describe:l=>l.map(a=>({id:a.id})),ask,work,policy:'',artRules:'',sceneRules:'',stage:true});
  assert.deepEqual(calls.map(c=>c[0]).sort(),['edit','narration-1','narration-2','narration-3','narration-4','outline','viewer']);
  assert.match(calls[0][1],/STAGES\. The video works like a small theatre play/);assert.match(calls.find(c=>c[0]==='narration-2')[1],/sentences that can be acted out/);
  assert.deepEqual(d.assets.map(a=>a.id),['box_open']);assert.deepEqual(d.plans,outline().scenes);validatePlan(validateDraft(d,catalog),long,catalog);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(work,'parts.json'),'utf8')).value,{total:6});
 }finally{fs.rmSync(work,{recursive:true,force:true})}
});
