import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {episodeIndex,findOverlap,rememberEpisode} from './topic-overlap.mjs';
import {postedVideo} from './web/board.js';

const dir=fs.mkdtempSync(path.join(os.tmpdir(),'v3-overlap-'));
try{
 const make=(id,{title,keyword,stage,en=[],urls=[]})=>{
  const f=path.join(dir,id,'factory');fs.mkdirSync(f,{recursive:true});
  const put=(n,x)=>fs.writeFileSync(path.join(f,n),JSON.stringify(x));
  put('request.json',{keyword});put('status.json',{stage,updatedAt:'2026-12-24T11:09:07Z'});put('evidence.json',{sources:urls.map(url=>({url}))});
  if(title)put('draft.json',{title,script:{groups:en.map(en=>({en}))}});
 };
 make('AUTO-V3-chip',{title:"Who Can Stop One Tiny Chip? US Chip Bill vs China's Rare Earths",keyword:'China rare earth curbs after US chip bill',stage:'COMPLETED',
  en:['Washington said the wider truce would be extended to July.','The deal caps trade tariffs between the United States and China.'],urls:['https://www.reuters.com/world/truce/?utm=1']});
 make('AUTO-V3-ships',{title:'Why Britain and Germany Raced to Build Battleships',keyword:'battleships',stage:'REVIEW_READY',en:['A fleet is expensive.']});
 make('AUTO-V3-new',{keyword:'Why did the Roman Empire fall',stage:'RESEARCH'});
 fs.mkdirSync(path.join(dir,'AUTO-V3-broken'));fs.mkdirSync(path.join(dir,'EP002'));
 const index=episodeIndex(dir,[{id:'press',title:'Why the Printing Press Changed Europe'}]);
 assert.equal(index.length,4);
 const find=(titles,links)=>findOverlap({titles:[titles].flat(),links},index).map(x=>[x.id,x.level,x.state]);
 // Told inside an episode with a different title.
 assert.deepEqual(find(['US and China agree to extend trade truce by six months','U.S., China Extend Trade Truce to July','US, China extend trade truce amid AI chip tensions']),[['AUTO-V3-chip','part','done']]);
 assert.deepEqual(find('Mỹ-Trung Quốc gia hạn đình chiến thương mại'),[['AUTO-V3-chip','part','done']]);
 // The same subject, a draft without a script, and a video only the channel has.
 assert.deepEqual(find('Why Did Britain and Germany Race to Build Battleships?'),[['AUTO-V3-ships','same','draft']]);
 assert.deepEqual(find('How the Roman Empire fell: why did the Roman Empire fall?'),[['AUTO-V3-new','same','draft']]);
 assert.deepEqual(find('How the printing press changed Europe'),[[null,'same','online']]);
 assert.deepEqual(find('rare earths'),[['AUTO-V3-chip','part','done']]);
 // The same article counts even when the headline shares no words.
 assert.deepEqual(find('Markets breathe again',['https://reuters.com/world/truce']),[['AUTO-V3-chip','part','done']]);
 for(const t of ['Ukraine and Russia trade blame over violations as Christmas truce begins','Why Was a Moderate Earthquake in China So Deadly?','Spain lottery awards billions',''])assert.deepEqual(find(t),[],t);
 // YouTube often gets a reworded title. The episode is then online, once.
 const online={id:'p1',title:"US Chip Bill vs China's Rare Earths: Who Can Stop a Chip?",publishedAt:'2026-12-24T11:21:58+00:00'};
 const listed=episodeIndex(dir,[online]);
 assert.equal(listed.length,3);assert.equal(listed.find(e=>e.id==='AUTO-V3-chip').state,'online');
 const made={title:"Who Can Actually Stop One Tiny Chip? US Chip Bill vs China's Rare Earths",status:{updatedAt:'2026-12-24T11:09:07Z'}};
 assert.equal(postedVideo(made,[online]),online);
 assert.equal(postedVideo({...made,title:online.title.toUpperCase()},[{...online,publishedAt:'2020-01-01T00:00:00Z'}])?.id,'p1');
 // Older than the export, a different subject, or no title: not this episode.
 assert.equal(postedVideo(made,[{...online,publishedAt:'2026-12-24T11:00:00Z'}]),null);
 assert.equal(postedVideo({...made,title:'Why Congress Tightened Chip Rules'},[online]),null);
 assert.equal(postedVideo({...made,title:''},[online]),null);assert.equal(postedVideo(made),null);
 // A finished episode is still compared after its folder is deleted; a draft is not.
 const memory=path.join(dir,'made.json');
 assert.equal(rememberEpisode(dir,'AUTO-V3-ships',memory),false);assert.equal(fs.existsSync(memory),false);
 assert.equal(rememberEpisode(dir,'AUTO-V3-chip',memory),true);assert.equal(rememberEpisode(dir,'AUTO-V3-chip',memory),true);
 assert.equal(JSON.parse(fs.readFileSync(memory,'utf8')).length,1);
 assert.equal(episodeIndex(dir,[],memory).filter(e=>e.id==='AUTO-V3-chip').length,1);
 fs.renameSync(path.join(dir,'AUTO-V3-chip'),path.join(dir,'moved'));
 const truce={titles:['Mỹ-Trung Quốc gia hạn đình chiến thương mại']};
 assert.deepEqual(findOverlap(truce,episodeIndex(dir)),[]);
 assert.equal(findOverlap(truce,episodeIndex(dir,[],memory))[0].state,'gone');
 assert.equal(findOverlap(truce,episodeIndex(dir,[online],memory))[0].state,'online');
 // A damaged file is neither trusted nor overwritten.
 fs.renameSync(path.join(dir,'moved'),path.join(dir,'AUTO-V3-chip'));fs.writeFileSync(memory,'{broken');
 assert.equal(episodeIndex(dir,[],memory).length,3);assert.throws(()=>rememberEpisode(dir,'AUTO-V3-chip',memory));
 assert.equal(fs.readFileSync(memory,'utf8'),'{broken');
 // An edited draft is read again.
 fs.writeFileSync(path.join(dir,'AUTO-V3-ships','factory','draft.json'),JSON.stringify({title:'The Great Pizza Race of Naples',script:{groups:[]}}));
 assert.equal(episodeIndex(dir).find(e=>e.id==='AUTO-V3-ships').title,'The Great Pizza Race of Naples');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
console.log('Overlap with made episodes, drafts, channel videos and shared sources passed.');
