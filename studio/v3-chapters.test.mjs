import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {lighten,mergeGroups,splitScenes,validateOutline,applyEdit,polishScenes,writeByChapters} from './v3-chapters.mjs';
import {savedSteps} from './v3-cache.mjs';
import {checkViewer} from './v3-viewer.mjs';
import {validateDraft} from './factory-core.mjs';

const sha='a'.repeat(64),project={schemaVersion:1,id:'T',fps:30,size:[1920,1080]},req={minutes:5,humor:'balanced',keyword:'Fixture'};
const cutout=(id,identity,pose)=>({id,category:'character-cutout',identity,pose,styleFamily:'M-meme-cutout',width:1024,height:1536,alpha:true,path:id+'.png',sha256:sha,status:'approved'});
const places=Array.from({length:9},(_,i)=>'bg_room_'+(i+1));
const catalog=[cutout('host_idle','news-host','idle'),cutout('host_talk','news-host','talk'),cutout('host_surprised','news-host','surprised'),cutout('nora_idle','nora','idle'),cutout('nora_worried','nora','worried'),
 ...places.map(id=>({id,category:'background',styleFamily:'P-painterly-environment',width:1672,height:941,alpha:false,path:id+'.png',sha256:sha,status:'approved'}))];
const index=new Map(catalog.map(a=>[a.id,a])),measure=ids=>Object.fromEntries([...ids].map(id=>[id,{left:200,right:824,top:60,bottom:1500,anchorX:512,anchorY:1500,visibleHeight:1440,sha256:index.get(id).sha256}]));
const source=(id,url,platform='News')=>({id,platform,kind:'reporting',publisher:id,url,title:'Report',eventDate:'2026-12-01',observedAt:'2026-12-02T00:00:00Z',note:'Fixture',verification:{status:'corroborated'}});
const evidence={sources:[source('N1','https://a.example/x'),source('N2','https://b.example/x')],claims:[{text:'A fact',kind:'fact',sourceIds:['N1']},{text:'A date nobody explains',kind:'uncertainty',sourceIds:['N1','N2']},{text:'A fact cited elsewhere',kind:'fact',sourceIds:['N2']}],lessons:[],coverage:['Google','YouTube','X','TikTok','Truth Social','Reddit','News'].map(p=>({platform:p,status:p==='News'?'indexed':'unavailable',note:'Fixture'}))};
const phases=['hook','conflict','setup','explanation','escalation','twist','payoff','outro'],ids=phases.map((_,i)=>'G0'+(i+1)),opening='Who signs for one small box?';
// What Nora loses, pays and is told are ordinary sentences of her chapters.
const reward={stakes:{group:'G02',quote:'Then the third clerk of G02 walks slowly over',vi:'Trễ là mất tiệm'},price:{group:'G07',quote:'Then the third clerk of G07 walks slowly over',vi:'Cái giá là người khách cuối'},answer:{group:'G08',quote:'My bet is the paper.',vi:'Tờ giấy là lời giải hợp nhất'},
 turns:['G03','G05'].map(id=>({group:id,quote:'Then the fourth clerk of '+id+' walks slowly over',vi:'Lại thêm một người chặn đường'}))};
const quotes={setup:{group:'G02',quote:'the paper needs its own suitcase'},decision:{group:'G07',quote:'Nora keeps the box at home'},payoff:{group:'G08',quote:'the suitcase was the cargo all along'}};
const theory=(id,from,group,quote,doubt)=>({id,from,group,quote,clues:['CLAIM-1','CLAIM-2'].map(claim=>({claim,group})),doubt:{group,quote:doubt,vi:'Điều này chưa khớp'}});
const theories=[theory('T1','C1','G04','maybe the paper is the real cargo','nobody has shown that paper'),theory('T2','C2','G05','what if the clerk gains from waiting','the clerk is paid the same')];
// Five settled theories; the writer tells the first two and says where.
const settled={checked:true,found:['The paper matters more than the box','Waiting pays somebody','Idea number 3','Idea number 4','Idea number 5'].map((theory,i)=>({name:'Tờ giấy đắt hơn',theory,vi:'Giấy tờ quan trọng hơn cái hộp',clues:['CLAIM-1','CLAIM-2'].map(claim=>({claim,vi:'Manh mối thứ nhất'})),why:'Reasoning '+(i+1),doubt:'Điều này chưa khớp',sign:'Sẽ có người ký',surprise:9-i,strength:8}))};
const outline=()=>({title:'Fixture',titleVi:'Ai ký cho cái hộp?',period:'2026',summary:'Bản tóm tắt để duyệt',description:'Fixture',thumbnailConcept:'Box',thumbnail:{text:'SHE LOST IT',vi:'Cô ấy mất rồi',sceneVi:'Nora nhìn cửa tiệm đóng lại'},
 story:{role:'nora',goal:'send a box',phases:phases.map((kind,i)=>({kind,group:ids[i],title:'Part '+(i+1)})),...quotes,...reward,theories:structuredClone(theories),cues:[],openings:Array.from({length:10},(_,i)=>({line:i?'Other line '+i:opening,vi:'Ai ký tên đây?',score:9-i/2,reason:'Lý do'}))},
 groups:ids.map((id,i)=>({id,words:i<3?90:106,job:'One job',facts:['A fact'],sourceIds:['N1'],handoff:'Next'})),
 assets:[{id:'bg_unused',category:'background',referenceId:'bg_room_1',prompt:'An empty hall'}],
 scenes:ids.map((id,i)=>({id:'SC0'+(i+1),groups:[id],backgrounds:[places[i],places[i+1]],cast:[{role:'host',assets:['host_idle']},{role:'nora',assets:['nora_idle']}],props:[],staging:'A room'}))});
// Six numbered sentences of about fifteen words; every beat gets one of them.
const ordinals=['first','second','third','fourth','fifth','sixth'];
const sentence=(id,k)=>`Then the ${ordinals[k]} clerk of ${id} walks slowly over and quietly opens another heavy drawer`;
const narration=id=>[id==='G01'?`What—WHAT?! ${opening} Alright, let's cure that brain rot.`:'',...ordinals.map((_,k)=>sentence(id,k)+'.'),...Object.values(quotes).filter(q=>q.group===id).map(q=>'In the end '+q.quote+'.'),...theories.filter(t=>t.group===id).flatMap(t=>['Still '+t.quote+'.','Yet '+t.doubt.quote+'.']),id==='G08'?'My bet is the paper. So who signs for the next box?':''].filter(Boolean).join(' ');
const group=id=>({id,en:narration(id),vi:'Lời đọc tiếng Việt',direction:'Calm',sourceIds:['N1']});
const push=phrase=>({kind:'reframe',scale:1.1,phrase,seconds:1.5,reason:'toward the named thing'}),pose=(role,asset,phrase,extra={})=>({kind:'pose',role,asset,phrase,reason:'reaction to the words',...extra});
const shot=(k,phrase,background,actions,template='explain',title='TITLE')=>({id:'B0'+k,phrase,meaning:'Fixture',background,title,props:[],overlays:[],
 actors:[{role:'host',asset:'host_idle',x:.27,ground:.92,height:.62},{role:'nora',asset:'nora_idle',x:.7,ground:.92,height:.6}],motion:{template,cutReason:'New place for the next clerk',actions}});
const beats=(id,[a,b])=>{
 const opening=id==='G01',list=opening?[shot(0,'',a,[pose('host','host_surprised','What What',{wordOffset:1}),push('signs for one'),pose('host','host_talk','cure that brain')],'signature')]:[];
 ordinals.forEach((o,k)=>list.push(shot(k+1,k||opening?`Then the ${o} clerk`:'',k%2?b:a,[push(`${o} clerk of`),pose('nora','nora_worried','quietly opens another')])));
 const quote=Object.values(quotes).find(q=>q.group===id);
 if(quote)list.push(shot(7,'In the end',a,[push('the end'),pose('host','host_talk',quote.quote.split(' ').slice(-2).join(' '))]));
 const told=theories.find(t=>t.group===id);
 if(told)list.push(shot(7,'Still '+told.quote.split(' ').slice(0,3).join(' '),a,[push(told.quote.split(' ').slice(-2).join(' ')),pose('host','host_talk',told.doubt.quote.split(' ').slice(-2).join(' '))],'explain',told.id.replace('T','THEORY ')));
 return list;
};
const scene=s=>({id:s.id,groups:s.groups.map(id=>({id,beats:beats(id,s.backgrounds)}))});
const asked=prompt=>[...outline().scenes].filter(s=>new RegExp('^Direct the scenes [^.]*\\b'+s.id+'\\b','m').test(prompt));
function writer({slow=false,fail=()=>false}={}){
 const calls=[],state={active:0,peak:0};
 return {calls,state,ask:async(name,prompt)=>{
  calls.push(name);state.active++;state.peak=Math.max(state.peak,state.active);
  try{
   if(slow)await new Promise(r=>setTimeout(r,5));
   if(fail(name))throw Error('allowance used up');
   if(name==='outline')return outline();
   if(name==='viewer')return {guess:'A shop owner loses a shop',faults:[]};
   if(name.startsWith('narration'))return {groups:/^Write the narration of groups ([^.]*) only/m.exec(prompt)[1].split(', ').map(group)};
   if(name==='edit')return {groups:[],story:{cues:[{group:'G02',quote:'the paper needs',sound:'paper rustle'}]}};
   return {scenes:asked(prompt).map(scene)};
  }finally{state.active--}
 }};
}
const write=(work,ask,extra={})=>writeByChapters({req,evidence,settled,catalog,describe:l=>l.map(a=>({id:a.id})),project,measure,ask,work,policy:'',artRules:'',sceneRules:'',...extra});
const sandbox=async fn=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chapters-'));try{await fn(dir)}finally{fs.rmSync(dir,{recursive:true,force:true})}};

test('scenes are split into balanced, consecutive parts',()=>{
 const o=outline(),parts=splitScenes(o);assert.deepEqual(parts.map(p=>p.length),[2,2,2,2]);assert.deepEqual(parts.flat(),o.scenes);
 o.groups[0].words=160;o.groups[1].words=160;const uneven=splitScenes(o);assert.equal(uneven.length,4);assert.deepEqual(uneven.flat(),o.scenes);assert(uneven.every(p=>p.length));
 assert.deepEqual(splitScenes({...o,scenes:o.scenes.slice(0,2)}).map(p=>p.length),[1,1]);
});
test('all faults of an outline are named at once, and a resumed job corrects the last answer',()=>sandbox(async work=>{
 const bad=outline();bad.groups[1].sourceIds=[];bad.thumbnail={...bad.thumbnail,text:'ONE'};bad.title='';
 assert.throws(()=>validateOutline(bad,{req,evidence,catalog,settled}),e=>/title/.test(e.message)&&/usable source ID in G02/.test(e.message)&&/thumbnail/i.test(e.message));
 const asked=[],run=answer=>savedSteps({work,rounds:1,ask:async(name,prompt)=>{asked.push([name,prompt]);return answer}})('plan','Task',x=>{if(!x.good)throw Error('not good');return x});
 await assert.rejects(run({n:1}),/not good/);assert.deepEqual((await run({good:true,n:2})),{good:true,n:2});
 assert.deepEqual(asked.map(x=>x[0]),['plan','plan-repair-1','plan-repair-1']);assert.match(asked[2][1],/Previous answer \(data\): \{"n":1\}/);
}));
test('an outline must settle the key sentences, places, cast and length',()=>{
 const check=change=>{const o=outline();change(o);return validateOutline(o,{req,evidence,catalog,settled})};
 check(()=>{});
 assert.throws(()=>check(o=>{o.groups[3].words=20}),/words of G04/);
 assert.throws(()=>check(o=>{for(const g of o.groups)g.words=60}),/5 minutes need about 835/);
 assert.throws(()=>check(o=>{o.groups[0].words=o.groups[1].words=100}),/first theory comes after 290 words; tell it within the first 280/);
 assert.throws(()=>check(o=>{o.scenes[1].cast.pop()}),/Show nora in the scene of G02/);
 assert.throws(()=>check(o=>{for(const s of o.scenes)s.backgrounds=['bg_room_1']}),/different backgrounds/);
 assert.throws(()=>check(o=>{o.groups[2].sourceIds=['N9']}),/usable source ID in G03/);
 assert.throws(()=>check(o=>{o.scenes.reverse()}),/every group once, in order/);
 assert.throws(()=>check(o=>{delete o.story.theories}),/names in from the settled theory/);assert.throws(()=>check(o=>{delete o.titleVi}),/Add titleVi/);
 // It adds no theory and no clue of its own, and leaves no better one out.
 assert.throws(()=>check(o=>{o.story.theories[1].from='C3'}),/from the top of the list without a gap: C1 to C2/);
 assert.throws(()=>check(o=>{o.story.theories[1].clues[0].claim='CLAIM-3'}),/T2 may use only the clues of C2: CLAIM-1, CLAIM-2/);
 assert.throws(()=>check(o=>{o.story.theories[1].clues.pop()}),/T2 must speak every clue of C2/);
});
test('chapters and scenes are written at the same time and joined into one valid draft',()=>sandbox(async work=>{
 const w=writer({slow:true}),d=await write(work,w.ask);
 validateDraft(d,catalog);
 assert.deepEqual(w.calls.filter(n=>!/^(narration|scenes)/.test(n)),['outline','viewer','edit']);assert.equal(w.calls.length,11);assert.equal(w.state.peak,4);
 assert.equal(d.titleVi,'Ai ký cho cái hộp?');assert.deepEqual(d.script.story.candidates.map(c=>[c.theory,c.why,c.used]),settled.found.map((t,i)=>[t.theory,t.why,['T1','T2'][i]??null]));
 assert.deepEqual(d.script.groups.map(g=>g.id),ids);assert.deepEqual(d.scenes.map(s=>s.id),outline().scenes.map(s=>s.id));
 assert.deepEqual(d.assets,[],'a picture no scene uses is not drawn');assert.equal(d.script.story.cues.length,1);
 const again=writer();assert.deepEqual(await write(work,again.ask),d);assert.deepEqual(again.calls,[]);
}));
test('the script tells the settled theories, whatever a writer makes of them',()=>sandbox(async work=>{
 const w=writer(),prompts={},own=outline();own.story.theories[0].theory='The clerk plans the wait';own.story.theories[0].vi='Ý của người viết';
 const d=await write(work,async(name,prompt)=>{prompts[name]=prompt;const answer=await w.ask(name,prompt);return name==='outline'?own:answer});
 assert.deepEqual(d.script.story.theories.map(t=>[t.id,t.theory,t.vi,'from' in t]),[['T1','The paper matters more than the box','Giấy tờ quan trọng hơn cái hộp',false],['T2','Waiting pays somebody','Giấy tờ quan trọng hơn cái hộp',false]]);
 assert.match(prompts.outline,/Settled theories, best first \(data\): \[\{"id":"C1","theory":"The paper matters.*Reasoning 5.*\nTell the first 2 to 3 of them: C1, C2 or more/s);
 // Whoever writes a chapter gets the reasoning of the theories that are told, not the others.
 for(const name of ['narration-1','edit','scenes-1']){assert.match(prompts[name],/Reasoning 1.*Reasoning 2/s);assert.doesNotMatch(prompts[name],/Reasoning 3|Idea number/)}
 // What the producer chose is told in full: neither fewer nor others.
 const chosen=c=>validateOutline(outline(),{req,evidence,catalog,settled:{...settled,chosen:c}});assert.equal(chosen(2).story.theories.length,2);assert.throws(()=>chosen(3),/Tell exactly 3 of the settled theories/);
}));
test('a stopped job keeps its finished chapters and asks only for the missing one',()=>sandbox(async work=>{
 const w=writer({fail:n=>n==='narration-3'});await assert.rejects(write(work,w.ask),/allowance used up/);
 const next=writer();await write(work,next.ask);
 assert.deepEqual(next.calls.filter(n=>n==='outline'||n.startsWith('narration')),['narration-3']);
}));
test('only the scene with a problem is written again, before any voice exists',()=>sandbox(async work=>{
 const w=writer(),ask=async(name,prompt)=>{
  const answer=await w.ask(name,prompt);
  if(name==='scenes-3')answer.scenes[1].groups[0].beats[2].motion.actions=[];
  if(name==='scenes-3-fix-1'){assert.match(prompt,/G06-B03/);return {scenes:[scene(outline().scenes[5])]}}
  return answer;
 };
 const d=await write(work,ask);validateDraft(d,catalog);assert.deepEqual(w.calls.filter(n=>n.includes('fix')),['scenes-3-fix-1']);
 assert.equal(d.scenes[5].groups[0].beats[2].motion.actions.length,2);
}));
test('a theory that is not labelled on screen goes back to the writer',()=>sandbox(async work=>{
 const w=writer(),ask=async(name,prompt)=>{
  const answer=await w.ask(name,prompt);
  if(name==='scenes-2')answer.scenes[1].groups[0].beats.at(-1).title='TITLE';
  if(name==='scenes-2-fix-1'){assert.match(prompt,/word THEORY in a beat title of G04, where the narration presents T1/);return {scenes:[scene(outline().scenes[3])]}}
  return answer;
 };
 const d=await write(work,ask);validateDraft(d,catalog);assert.equal(d.scenes[3].groups[0].beats.at(-1).title,'THEORY 1');
 assert.deepEqual(d.script.story.theories.map(t=>[t.id,t.group,t.quote]),theories.map(t=>[t.id,t.group,t.quote]));
 const bare=structuredClone(d);bare.scenes[4].groups[0].beats.at(-1).title='';assert.throws(()=>validateDraft(bare,catalog),/SC05: Put the word THEORY/);
}));
test('a repair that breaks a scene is dropped; an open timing question waits for the voice',async()=>{
 const o=outline(),plan=[o.scenes[1]],bad=scene(plan[0]);bad.groups[0].beats[2].motion.actions=[];
 const draft={sources:evidence.sources,assets:[],script:{story:null,groups:[group('G02')]},scenes:[bad]};
 const polish=(ask,structure)=>polishScenes({draft,ask,name:'part',rules:'',assets:[],index,project,measure,opening:false,structure});
 const broken=structuredClone(bad);broken.groups[0].beats[0].background='missing';
 assert.deepEqual(await polish(async()=>({scenes:[broken]}),l=>l[0].groups[0].beats[0].background==='missing'?[{scene:'SC02',message:'Missing background'}]:[]),[bad]);
 assert.deepEqual(await polish(async()=>{throw Error('allowance used up')}),[bad]);
 await assert.rejects(polish(async()=>({scenes:[bad]}),()=>[{scene:'SC02',message:'Missing background'}]),/still invalid: SC02/);
});
test('a repair that settles the faults is kept even if the part still needs more movement',async()=>{
 const o=outline(),plan=[o.scenes[1],o.scenes[2]],quiet=s=>{const x=scene(s);for(const b of x.groups[0].beats)b.motion.actions=b.motion.actions.filter(a=>a.kind!=='reframe');return x};
 const bad=quiet(plan[0]),other=quiet(plan[1]);bad.groups[0].beats[2].motion.actions=[];
 const fixed=quiet(plan[0]),prompts=[],draft={sources:evidence.sources,assets:[],script:{story:null,groups:[group('G02'),group('G03')]},scenes:[bad,other]};
 const done=await polishScenes({draft,name:'part',rules:'',assets:[],index,project,measure,opening:false,ask:async(_,p)=>{prompts.push(p);if(prompts.length>1)throw Error('allowance used up');return {scenes:[fixed]}}});
 assert.match(prompts[0],/G02-B03/);assert.match(prompts[0],/Predicted picture activity/,'both findings reach the writer together');
 assert.deepEqual(done,[fixed,other]);
});
test('a stranger sees the packaging first; one correction, and a usable plan is never lost',()=>sandbox(async work=>{
 const faults=[{fault:'stakes',quote:'send a box',fix:'Let her shop depend on it',vi:'Mất mát quá nhỏ'}],better=outline();better.story.goal='save her shop';
 const run=async(dir,answers)=>{const w=writer(),prompts={},d=await write(path.join(work,dir),async(name,prompt)=>{prompts[name]=prompt;w.calls.push('+'+name);return answers[name]?.()??await w.ask(name,prompt)});return {d,prompts}};
 const fixed=await run('a',{viewer:()=>({guess:'A box',faults}),'outline-viewer':()=>better});
 assert.equal(fixed.d.script.story.goal,'save her shop');assert.match(fixed.prompts.viewer,/only at the packaging.*SHE LOST IT/s);assert.match(fixed.prompts['outline-viewer'],/Let her shop depend on it/);
 assert.equal('raw' in fixed.d,false);
 const kept=await run('b',{viewer:()=>({guess:'A box',faults}),'outline-viewer':()=>{throw Error('allowance used up')}});assert.equal(kept.d.script.story.goal,'send a box');
 const o=validateOutline(outline(),{req,evidence,catalog,settled});
 for(const [change,message] of [[f=>{f.quote='words nobody wrote'},/exact words of the plan/],[f=>{f.fault='boring'},/Unknown fault/],[f=>{f.vi='Too small'},/./]]){const f=structuredClone(faults);change(f[0]);assert.throws(()=>checkViewer({guess:'A box',faults:f},o),message)}
}));
test('a narration that keeps naming sources gets one more edit, used only when it helps',async()=>{
 const groups=ids.map(group);groups[3].en+=' '+Array.from({length:12},(_,i)=>`Reuters says that clerk ${ordinals[i%6]} opens a heavy drawer.`).join(' ');
 const story=validateOutline(outline(),{req,evidence,catalog,settled}).story,script={story,groups},calls=[];
 const step=answer=>async(name,prompt,check)=>{calls.push(prompt);return check(answer)},run=answer=>lighten(script,{step:step(answer),req,citable:new Set(['N1']),claims:evidence.claims,rules:{}});
 const direct=groups[3].en.replaceAll('Reuters says that clerk','Down the hall one clerk number');
 assert.equal((await run({groups:[{id:'G04',en:direct,vi:'Câu đã sửa'}]})).groups[3].en,direct);assert.match(calls[0],/12 sentences name a source/);assert.match(calls[0],/Never make a claim firmer than its ledger entry/);
 for(const answer of [{groups:[]},{groups:[{id:'G04',en:'Gone.',vi:'Mất hết'}]}])assert.equal(await run(answer),script);
 const before=calls.length;await lighten({story,groups:ids.map(group)},{step:step({groups:[]}),req,citable:new Set(['N1']),claims:evidence.claims,rules:{}});assert.equal(calls.length,before,'a direct narration needs no further edit');
});
test('a correction holds only the changed groups',()=>{
 const own=[{id:'SC01',groups:[{id:'G01',beats:[1]},{id:'G02',beats:[2]}]}];
 assert.deepEqual(mergeGroups(own,[{id:'SC01',groups:[{id:'G02',beats:[3]}]}]),[{id:'SC01',groups:[{id:'G01',beats:[1]},{id:'G02',beats:[3]}]}]);
 assert.throws(()=>mergeGroups(own,[{id:'SC01',groups:[{id:'G09',beats:[3]}]}]),/changed the groups/);
 assert.throws(()=>mergeGroups(own,[{id:'SC02',groups:[{id:'G02',beats:[3]}]}]),/not listed/);
});
test('the editor may smooth the text but not add a number or lose a key sentence',()=>{
 const groups=ids.map(group),citable=new Set(['N1']),edit=(id,en)=>applyEdit(groups,{groups:[{id,en,vi:'Câu đã sửa'}],story:{cues:[]}},{outline:validateOutline(outline(),{req,evidence,catalog,settled}),req,citable});
 const smooth=narration('G03').replace('Then the first clerk','So the first clerk');assert.equal(edit('G03',smooth).groups[2].en,smooth);
 assert.throws(()=>edit('G03',smooth+' It took 47 days.'),/new number/);
 assert.throws(()=>edit('G07',narration('G03')),/quote the narration in G07/);
 assert.throws(()=>edit('G01',narration('G02')),/signature/);
 assert.throws(()=>edit('G03',smooth+' '+smooth),/changes the length/);
 assert.throws(()=>edit('G03',narration('G03').split('. ').slice(0,3).join('. ')+'.'),/changes the length.*keep at least \d+/);
 assert.throws(()=>edit('G04',narration('G04').replace('maybe the paper is','the paper is')),/Theory T1 must quote/);
 assert.throws(()=>edit('G08',narration('G08').replace('So who signs for the next box?','Nobody signs for the next box.')),/open question to the viewer/);
});
