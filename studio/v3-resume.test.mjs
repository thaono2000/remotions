// Exercise the real cache path and the real command with local fixtures only.
// Never invoke a model, an image service or a video renderer in the logic suite.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {prepareArtwork} from './factory.mjs';
import {fingerprint,remember} from './v3-cache.mjs';
import {fileDigest} from './public-media.mjs';
import {saveStock} from './v3-research-store.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const tmp=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'studio-v3-resume-')));
const factory=path.join(tmp,'factory');
const originalFetch=globalThis.fetch;
let calls=0;
globalThis.fetch=async()=>{calls++;throw Error('Offline fixture')};
try{
 fs.mkdirSync(path.join(tmp,'assets'));
 fs.mkdirSync(factory);
 const workflow=path.join(tmp,'workflow.json');
 fs.writeFileSync(workflow,JSON.stringify({
  local:{class_type:'Fixture',inputs:['__PROMPT__','__REFERENCE__','__PREFIX__','__SEED__']}
 }));
 const config={cutoutWorkflow:workflow,localImageWorkflowAudited:true,imageLicenseEvidence:'fixture'};
 const assets=[{id:'source',sha256:'f'.repeat(64)}];
 const request={id:'receipt',category:'prop',referenceId:'source',prompt:'Loan offer'};
 const draft={assets:[request]};
 const key=fingerprint({request,reference:assets[0].sha256,workflow:fileDigest(workflow),license:'fixture'});
 const dest=path.join(tmp,'assets','receipt-'+key.slice(0,16)+'.png');
 fs.writeFileSync(dest,'cached bytes');
 const record={id:request.id,requestHash:key,path:path.relative(root,dest).split(path.sep).join('/'),sha256:fileDigest(dest)};
 remember(path.join(factory,'image-cache'),'receipt-'+key.slice(0,20),key,record);
 const resume=options=>prepareArtwork(tmp,factory,draft,assets,{...config,...options});
 const cached=await resume();
 assert.equal(cached.serviceChecked,false);
 assert.deepEqual(cached.records,[record]);
 assert.equal(calls,0);
 await assert.rejects(resume({localImageWorkflowAudited:false}),/Audited/);
 fs.writeFileSync(dest,'changed bytes');
 await assert.rejects(resume(),/changed candidate/);
 assert.equal(calls,0);
 fs.unlinkSync(dest);
 await assert.rejects(resume(),/Offline fixture/);
 assert.equal(calls,1);
}finally{
 globalThis.fetch=originalFetch;
 fs.rmSync(tmp,{recursive:true,force:true});
}

// The whole command in a copy of the Studio. A stand-in for Claude gives the
// listed answers in order and fails on any other call; one for Python only
// notes what it was asked to run.
const box=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'studio-script-stop-'))),at=(...p)=>path.join(box,...p),id='AUTO-V3-stop',keyword='Fixture box';
try{
 for(const d of ['studio','asset-library','packages/example/src/studio-v3'])fs.mkdirSync(at(d),{recursive:true});
 for(const n of fs.readdirSync(path.join(root,'studio')))if(/\.mjs$/.test(n)&&!/\.test\./.test(n)||['ryan.config.json','news-sources.json'].includes(n))fs.copyFileSync(path.join(root,'studio',n),at('studio',n));
 fs.mkdirSync(path.dirname(at('studio/web/ai-time.mjs')),{recursive:true});fs.copyFileSync(path.join(root,'studio/web/ai-time.mjs'),at('studio/web/ai-time.mjs'));
 fs.copyFileSync(path.join(root,'packages/example/src/studio-v3/motion.mjs'),at('packages/example/src/studio-v3/motion.mjs'));
 const art=(id,category,more)=>{const file='asset-library/'+id+'.png';fs.writeFileSync(at(file),id);return {id,category,width:1024,height:1024,status:'approved',path:file,sha256:fileDigest(at(file)),...more}};
 const person=(id,identity,pose)=>art(id,'character-cutout',{identity,pose,styleFamily:'M-meme-cutout',alpha:true}),place=id=>art(id,'background',{styleFamily:'P-painterly-environment'});
 fs.writeFileSync(at('asset-library/asset-registry.json'),JSON.stringify({assets:[person('host_idle','news-host','idle'),person('host_surprised','news-host','surprised'),...['idle','worried','glad'].map(p=>person('nora_'+p,'nora',p)),place('bg_1'),place('bg_2'),art('box','prop',{alpha:true})]}));
 const tool=(name,body)=>{fs.writeFileSync(at(name),body,{mode:0o755});return at(name)},queue=list=>fs.writeFileSync(at('answers.json'),JSON.stringify(list)),left=()=>JSON.parse(fs.readFileSync(at('answers.json'))).length;
 const claudePath=tool('claude.cjs',`#!${process.execPath}
const fs=require('fs'),file=${JSON.stringify(at('answers.json'))};
if(process.argv[2]==='auth')console.log('{"loggedIn":true,"authMethod":"claude.ai"}');
else{
 fs.readFileSync(0);const [answer,...rest]=JSON.parse(fs.readFileSync(file));if(!answer)process.exit(1);
 fs.writeFileSync(file,JSON.stringify(rest));console.log(JSON.stringify({type:'result',is_error:false,result:JSON.stringify(answer),modelUsage:{'claude-opus-5-6':{}}}));
}`);
 const pythonPath=tool('python.sh','#!/bin/sh\necho "$1" >> '+JSON.stringify(at('python.txt'))+'\n'),recordings=()=>fs.readFileSync(at('python.txt'),'utf8').split('\n').filter(x=>x.endsWith('voice.py')).length;
 fs.writeFileSync(at('studio/factory.local.json'),JSON.stringify({agentProvider:'claude',claudePath,pythonPath,whisperModelPath:'studio/ryan.config.json',modelLicenseEvidence:'fixture',existingArtworkLicenseEvidence:'fixture'}));
 const source=(id,url)=>({id,platform:'News',kind:'reporting',publisher:id,url,title:'Report',eventDate:'2026-12-01',observedAt:'2026-12-02T00:00:00Z',note:'Fixture',verification:{status:'corroborated'}}),none={sources:[],coverage:[],lessons:[]};
 const verified={sources:[source('N1','https://a.example/x'),source('N2','https://b.example/x')],claims:[{text:'The clerk says the paper is worth more than the box',kind:'fact',sourceIds:['N1']},{text:'The stamp was ordered in May',kind:'fact',sourceIds:['N1','N2']}],lessons:[],coverage:['Google','YouTube','X','TikTok','Truth Social','Reddit','News'].map(platform=>({platform,status:platform==='News'?'indexed':'unavailable',note:'Fixture'}))};
 saveStock(box,{request:{keyword},collectedAt:Date.now(),packets:{news:none,social:none,channels:none},verified});
 const vi='Một câu tiếng Việt để duyệt',claims=['CLAIM-1','CLAIM-2'],cast=[{role:'host',assets:['host_idle','host_surprised']},{role:'nora',assets:['nora_idle','nora_worried','nora_glad']}];
 // The theories come before the script and belong to the evidence.
 const ideas=(...names)=>({theories:names.map((theory,i)=>({name:'Tên của ý '+theory,theory,vi,clues:claims.map(claim=>({claim,vi})),why:vi,doubt:vi,sign:vi,surprise:9-i,strength:8}))}),clean={faults:[]},same={repeats:[]};
 const script=quote=>({title:'Fixture',titleVi:vi,period:'2026',summary:vi,description:'Fixture',thumbnailConcept:'Box',thumbnail:{text:'SHE LOST IT',vi,sceneVi:vi},assets:[],
  script:{story:{role:'nora',goal:'send a box',phases:[['hook','G01'],['explanation','G02'],['payoff','G03']].map(([kind,group])=>({kind,group,title:'Part'})),setup:{group:'G02',quote:'the paper needs a suitcase'},decision:{group:'G03',quote:'Nora keeps the box'},payoff:{group:'G03',quote:'the suitcase was the cargo'},stakes:{group:'G01',quote:'Miss it and her shop is gone.',vi},price:{group:'G03',quote:'It costs her a customer.',vi},answer:{group:'G03',quote:'My bet is the stamp.',vi},cues:[],
   theories:[{id:'T1',from:'C1',group:'G02',quote,clues:claims.map(claim=>({claim,group:'G02'})),doubt:{group:'G02',quote:'nobody has shown it',vi}}],
   openings:Array.from({length:10},(_,i)=>({line:'Line '+i,vi,score:9-i/2,reason:vi}))},
   groups:[['G01',"What—WHAT?! Who signs for one box? Alright, let's cure that brain rot. Miss it and her shop is gone."],['G02','See, the paper needs a suitcase, and '+quote+', but nobody has shown it.'],['G03','So Nora keeps the box, because the suitcase was the cargo. It costs her a customer. My bet is the stamp. Who signs next?']].map(([id,en])=>({id,en,vi,direction:'Calm',sourceIds:['N1']}))},
  scenes:[{id:'SC01',groups:['G01'],backgrounds:['bg_1'],cast,props:['box'],staging:'Nora stares at a box'},{id:'SC02',groups:['G02','G03'],backgrounds:['bg_2'],cast,props:['box'],staging:'The box stays'}]});
 const {factoryDetail}=await import(pathToFileURL(at('studio/factory.mjs'))),episode=(...p)=>at('studio/projects',id,'factory',...p),drawn=()=>fs.existsSync(episode('candidates.json'));
 const run=(...args)=>{const r=spawnSync(process.execPath,[at('studio/factory.mjs'),...args],{cwd:box,encoding:'utf8',env:{...process.env,STUDIO_BUNX:'true'}});return {ok:r.status===0,said:r.stdout+r.stderr,...factoryDetail(id)}};
 queue([ideas('The stamp came first','B','C','D','E'),clean,script('maybe the paper is worth more than the box'),{repeats:[{id:'T1',of:'CLAIM-1',quote:'the paper is worth more than the box',vi}]},script('maybe the stamp came before the box'),same]);
 const first=run('start',id,JSON.stringify({keyword,minutes:.75}));
 assert.equal(first.status.stage,'SCRIPT_READY',first.said);assert.equal(first.ok,true);assert.equal(first.timings.at(-1).result,'SCRIPT_READY');
 // The words that only repeated a claim were replaced before anybody read them.
 assert.equal(left(),0);assert.match(first.draft.script.groups[1].en,/maybe the stamp came before/);const told=x=>x.draft.script.story.theories.map(t=>t.theory),list=x=>[x.theories.found,x.theories.earlier].map(l=>l.map(t=>t.theory).join(''));
 assert.deepEqual(told(first),['The stamp came first']);assert.deepEqual(list(first),['The stamp came firstBCDE','']);assert.deepEqual(first.theories.choose,[1,2]);assert.equal(first.scriptReview.approved,false);assert.deepEqual(first.scriptReview.repeats,[]);assert.equal(first.evidence.claims.length,2);
 const again=run('resume',id);assert.equal(again.status.stage,'SCRIPT_READY',again.said);assert.deepEqual(again.scriptReview,first.scriptReview,'waiting needs no new answer');
 const wrong=run('approve-script',id,'0'.repeat(64));assert.equal(wrong.ok,false);assert.equal(wrong.status.stage,'SCRIPT_READY');assert.equal(wrong.scriptReview.approved,false);
 // Other ideas from the same facts leave the script as it is, and never repeat one.
 const ask=(cmd,value)=>run(cmd,id,JSON.stringify(value));queue([ideas('F','G','H','I','J'),clean]);
 const other=ask('theories',{draftHash:first.draftHash});assert.equal(other.status.stage,'SCRIPT_READY',other.said);assert.equal(left(),0);assert.deepEqual(list(other),['FGHIJ','The stamp came firstBCDE']);assert.deepEqual([other.draftHash,other.scriptReview],[first.draftHash,first.scriptReview]);
 for(const [cmd,value] of [['theories',{draftHash:'0'}],['rewrite',{draftHash:'0',picks:[1]}],['rewrite',{draftHash:first.draftHash,picks:[]}],['rewrite',{draftHash:first.draftHash,picks:[12]}]]){const no=ask(cmd,value);assert.equal(no.ok,false);assert.deepEqual([no.status.stage,no.draftHash,list(no)],['SCRIPT_READY',first.draftHash,list(other)],'a refused request changes nothing')}
 // The chosen one moves to the front and is the only one told; the old script stays in the history.
 queue([script('maybe the box is only the label'),same]);
 const chosen=ask('rewrite',{draftHash:first.draftHash,picks:[6]});assert.equal(chosen.status.stage,'SCRIPT_READY',chosen.said);assert.equal(left(),0);assert.deepEqual(told(chosen),['B']);assert.deepEqual(list(chosen),['BFGHI','JThe stamp came firstCDE']);
 assert.notEqual(chosen.scriptReview.key,first.scriptReview.key);assert.equal(chosen.evidence.claims.length,2);const [past]=fs.readdirSync(episode('revision-history'));assert.deepEqual(told({draft:JSON.parse(fs.readFileSync(episode('revision-history',past,'draft.json')))}),['The stamp came first']);
 assert.equal(drawn(),false);assert.equal(recordings(),0);
 // Now it goes on until the voice, which the stand-in does not record.
 const on=run('approve-script',id,chosen.scriptReview.key);assert.equal(on.scriptReview.approved,true,on.said);assert.equal(on.status.stage,'BLOCKED');assert.equal(drawn(),true,on.said);assert.equal(recordings(),1,on.said);
 for(const cmd of ['theories','rewrite'])assert.equal(ask(cmd,{draftHash:on.draftHash,picks:[1]}).ok,false,'an approved script is not replaced');
 const revised=group=>{queue([{explanation:'Fixture',groups:[group]}]);return run('revise',id,JSON.stringify({feedback:'Fixture',draftHash:factoryDetail(id).draftHash}))};
 const calmer=revised({id:'G02',direction:'Calmer'});assert.equal(calmer.scriptReview.approved,true,calmer.said);assert.equal(recordings(),2,'a delivery note keeps the approval');
 const reworded=revised({id:'G02',vi:vi+' lần nữa'});assert.equal(reworded.status.stage,'SCRIPT_READY',reworded.said);assert.equal(reworded.scriptReview.approved,false);assert.equal(recordings(),2);
 // An episode from before this step does not carry the flag and never waits.
 const {scriptApproval,...older}=reworded.request;assert.equal(scriptApproval,true);fs.writeFileSync(episode('request.json'),JSON.stringify(older));
 const old=run('resume',id);assert.equal(old.scriptReview,null);assert.equal(recordings(),3,old.said);
}finally{fs.rmSync(box,{recursive:true,force:true})}
console.log('PASS verified artwork reuse, changed file protection, lazy local service check and the stop at the script');
