import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {checkFound,findTheories,keepTheories,pickTheories,savedTheories,theoryPrompt} from './v3-theories.mjs';

const source=(id,originDomain)=>({id,publisher:id,originDomain,title:'Report',eventDate:'2026-12-01',kind:'reporting',note:'Fixture',url:'https://'+originDomain+'/x'});
const evidence={sources:[source('N1','a.example'),source('N2','b.example'),source('N3','a.example')],claims:[
 {text:'The shares were handed over on 18 December',kind:'fact',sourceIds:['N1']},{text:'Comments on the rule close on 11 January',kind:'fact',sourceIds:['N2']},
 {text:'The company calls it a gift',kind:'attributed-claim',sourceIds:['N3']},{text:'Nobody says why the date was chosen',kind:'uncertainty',sourceIds:['N1','N2']}]};
const req={minutes:5,humor:'balanced',keyword:'Fixture'};
const idea=(n,change={})=>({name:'Trao quà trước hạn '+n,theory:'Idea '+n+' about the date',vi:'Món quà số '+n+' đến trước khi luật chốt',clues:[1,2,3].map(c=>({claim:'CLAIM-'+c,vi:'Dữ kiện số '+c+' có ngày rõ ràng'})),
 why:'Quà đã trao trước khi hết hạn góp ý cho bản nháp số '+n+'.',doubt:'Có thể chỉ là lịch nghỉ lễ.',sign:'Luật sẽ giữ nguyên ngày trao.',surprise:9-n,strength:8,...change});
const five=(change=()=>{})=>{const list=[0,1,2,3,4].map(n=>idea(n));change(list);return {theories:list}};
const sandbox=async fn=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'theories-'));try{return await fn(dir)}finally{fs.rmSync(dir,{recursive:true,force:true})}};
// The finder and the second reader with prepared answers; an Error is a failed call.
const desk=(...answers)=>{const calls=[];return {calls,ask:async(name,prompt)=>{calls.push({name,prompt});const next=answers.shift();if(next instanceof Error)throw next;return next}}};
const fault=(id,quote,more={})=>({id,fault:'generic',of:null,quote,vi:'Câu này đúng với mọi công ty',...more}),none={faults:[]};

test('five theories, each with its chain of clues, come back best first',()=>{
 const list=checkFound(five(l=>{l[4].surprise=10;l[0].extra='dropped'}),evidence);
 assert.deepEqual(list.map(t=>t.theory[5]),['4','0','1','2','3']);assert.equal('extra' in list[1],false);assert.deepEqual(Object.keys(list[0]),['name','theory','vi','clues','why','doubt','sign','surprise','strength']);
 for(const [change,message] of [
  [l=>{l.pop()},/exactly five theories/],
  [l=>{l[1].clues.pop()},/Theory 2: rest it on 3 to 4 different claims/],
  [l=>{l[1].clues[2]={...l[1].clues[0]}},/3 to 4 different claims/],
  [l=>{l[2].clues[0].claim='CLAIM-9'},/Theory 3: CLAIM-9 is not in the ledger/],
  [l=>{l[0].why=''},/Theory 1: write why as one line/],
  [l=>{l[0].vi='một '.repeat(80)},/vi has 80 words; use at most 65/],
  [l=>{l[0].surprise=11},/numbers from 1 to 10/],
  [l=>{l[2].name=l[1].name},/a name of its own/],
  [l=>{l[3].why='Theo CLAIM-2 thì quà đến trước.'},/does not know the CLAIM numbers/],
  [l=>{l[3].theory='*** needed the date'},/office or role/],
  [l=>{l[3].doubt='It may be a coincidence.'},/in Vietnamese with full diacritics/]
 ])assert.throws(()=>checkFound(five(change),evidence),message);
 // Two pages of one outlet are one publisher, and opinions alone carry nothing.
 const same={...evidence,claims:evidence.claims.map(c=>({...c,sourceIds:['N1','N3']}))},opinions={...evidence,claims:evidence.claims.map(c=>({...c,kind:'attributed-claim'}))};
 assert.throws(()=>checkFound(five(),same),/at least two publishers/);assert.throws(()=>checkFound(five(),opinions),/kind fact or context/);
});
test('the finder gets the whole ledger, the limits and the ideas that were already seen',()=>{
 const text=theoryPrompt({req,evidence:{...evidence,sources:[...evidence.sources,{...source('N4','c.example'),verification:{status:'metadata-only'}}]},refused:[idea(7)]});
 assert.match(text,/"id":"CLAIM-4","text":"Nobody says why/);assert.match(text,/Never say or hint that a named or identifiable person/);assert.match(text,/A forecast, an if-then calculation, a warning, a summary or advice is not a theory/);
 assert.match(text,/A clue says only what the text of its claim says/);assert.match(text,/wants others \(data\).*\["Idea 7 about the date"\]/);assert.doesNotMatch(text,/"id":"N4"/,'a page nobody could read supports nothing');assert.doesNotMatch(theoryPrompt({req,evidence}),/wants others/);
});
test('a theory with a proven fault is replaced; what stays faulty goes last and says why',()=>sandbox(async work=>{
 const generic=fault('C2','Idea 1 about the date'),d=desk(five(),{faults:[generic]},five(l=>{l[1]=idea(6,{surprise:8})}),none);
 const span=(name,task)=>task(),result=await findTheories({req,evidence,ask:d.ask,work,span}),{found,earlier,checked}=result;
 assert.deepEqual(d.calls.map(c=>c.name.replace(/-[0-9a-f]{12}$/,'')),['theories','theories-read','theories-1','theories-read']);assert.equal(checked,true);
 assert.match(d.calls[2].prompt,/"id":"C2","fault":"generic".*keep the idea and its name if it stands without the fault.*otherwise replace it.*\nYour previous five/s);assert(found.some(t=>t.theory==='Idea 6 about the date'));assert(found.every(t=>!t.fault));
 // The refused idea is not thrown away: the producer may still like it.
 assert.deepEqual(earlier.map(t=>[t.theory,t.fault]),[['Idea 1 about the date',generic.vi]]);
 // A corrected idea keeps its name and replaces its first version.
 await sandbox(async other=>{const fixed=desk(five(),{faults:[generic]},five(l=>{l[1].vi='Món quà đến trước khi luật chốt'}),none),r=await findTheories({req,evidence,ask:fixed.ask,work:other,span});assert.deepEqual([r.found[1].vi,r.found[1].fault,r.earlier],['Món quà đến trước khi luật chốt',undefined,[]])});
 // Finished answers are kept, so a job that stopped asks for nothing twice.
 const again=desk();assert.deepEqual(await findTheories({req,evidence,ask:again.ask,work,span}),result);assert.equal(again.calls.length,0);
 await sandbox(async other=>{
  const last=await findTheories({req,evidence,ask:async name=>name.startsWith('theories-read')?{faults:[generic]}:five(),work:other,span});
  assert.equal(last.found.at(-1).theory,'Idea 1 about the date');assert.equal(last.found.at(-1).fault,generic.vi);assert.equal(last.found.filter(t=>t.fault).length,1);
 });
}));
test('the second reader must quote the fault, and its failure never costs the five',async()=>{
 const run=(...answers)=>sandbox(async work=>{const d=desk(five(),...answers);return {...await findTheories({req,evidence,ask:d.ask,work,rounds:0}),calls:d.calls}});
 const invented=await run({faults:[fault('C1','words nobody wrote')]},none);assert.equal(invented.checked,true);assert.match(invented.calls[2].prompt,/exact words of that theory/);assert(invented.found.every(t=>!t.fault));
 const repeated=await run({faults:[fault('C1','Comments on the rule close',{fault:'repeat',of:'CLAIM-2'})]});assert.equal(repeated.found.at(-1).theory,'Idea 0 about the date');
 for(const answers of [[Error('allowance used up')],[{faults:[fault('C9','x y z')]},{faults:[fault('C9','x y z')]}]]){const r=await run(...answers);assert.equal(r.checked,false);assert.equal(r.found.length,5)}
 // A replacement that fails its own checks leaves the usable five in place.
 await sandbox(async work=>{const d=desk(five(),{faults:[fault('C1','Idea 0 about the date')]},Error('offline'));const r=await findTheories({req,evidence,ask:d.ask,work});assert.equal(r.found.length,5);assert.equal(r.found.at(-1).fault,'Câu này đúng với mọi công ty')});
});
test('the list belongs to its evidence; the picks of the producer move to the front',()=>sandbox(async folder=>{
 const found=checkFound(five(),evidence),earlier=[5,6].map(n=>idea(n)),names=list=>list.map(t=>Number(t.theory[5]));
 assert.equal(savedTheories(folder,evidence.claims),null);
 const saved=keepTheories(folder,evidence.claims,{found,checked:true,earlier},new Date(0));assert.deepEqual(savedTheories(folder,evidence.claims),saved);assert.equal(saved.chosen,null);
 assert.equal(savedTheories(folder,evidence.claims.slice(1)),null,'other claims need other theories');
 // The count runs through the five and then through the earlier ones.
 const picked=pickTheories(saved,[1,6],5);assert.deepEqual([names(picked.found),names(picked.earlier),picked.chosen],[[1,6,0,2,3],[4,5],2]);
 for(const [picks,message] of [[[0],/Chọn từ 2 đến 3/],[[0,1,2,3],/Chọn từ 2 đến 3/],[[0,0],/đã thay đổi/],[[0,7],/đã thay đổi/],[['0',1],/đã thay đổi/],[undefined,/đã thay đổi/]])assert.throws(()=>pickTheories(saved,picks,5),message);
}));
