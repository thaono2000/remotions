import fs from 'node:fs';
import path from 'node:path';
import {terms} from './daily-news.mjs';
import {atomic} from './v3-cache.mjs';
import {postedVideo} from './web/board.js';

// Warns that an idea repeats an episode that already exists. It compares words,
// not meaning, so it advises and never blocks: a new angle can be worth making.
const vague=new Set('did does doing just can could may might you your one keep keeps give gives pick big down get gets make makes most only made other some still such then there these those use used way who whom'.split(' '));
const stem=t=>t.length>5?t.replace(/(ing|ed|es|s)$/,''):t.length>4?t.replace(/s$/,''):t;
const words=text=>new Set([...terms(text)].filter(t=>!vague.has(t)).map(stem));
const shared=(keys,set)=>keys.filter(k=>set.has(k)).length;
const link=value=>{try{const u=new URL(value);return u.hostname.replace(/^www\./,'')+u.pathname.replace(/\/$/,'')}catch{return null}};

// The plain facts of an episode, small enough to keep after it is deleted.
function facts(folder,id){
 const read=n=>{try{return JSON.parse(fs.readFileSync(path.join(folder,'factory',n),'utf8'))}catch{return null}};
 const [request,draft,status,evidence]=['request.json','draft.json','status.json','evidence.json'].map(read);
 const title=draft?.title||request?.keyword;
 return title?{id,title,keyword:request?.keyword??'',finishedAt:status?.stage==='COMPLETED'?status.updatedAt:null,
  text:(draft?.script?.groups??[]).map(g=>g.en).join(' '),links:(evidence?.sources??[]).map(s=>s.url).filter(Boolean)}:null;
}
const compare=(e,state)=>({id:e.id,title:e.title,finishedAt:e.finishedAt,state,
 names:[e.title,e.keyword].filter(Boolean).map(words),script:words(e.text),links:new Set(e.links.map(link).filter(Boolean))});

const cache=new Map();
function episode(folder,id){
 const stamp=['request.json','draft.json','status.json','evidence.json'].map(n=>path.join(folder,'factory',n))
  .map(f=>fs.existsSync(f)?fs.statSync(f).mtimeMs:0).join();
 const known=cache.get(folder);
 if(known?.stamp===stamp)return known.value;
 const made=facts(folder,id),value=made&&compare(made,made.finishedAt?'done':'draft');
 cache.set(folder,{stamp,value});
 return value;
}
const remembered=file=>file&&fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8'))
 .filter(e=>[e?.id,e?.title,e?.text].every(x=>typeof x==='string')&&Array.isArray(e.links)):[];
// A finished episode is often deleted once it is online, to free the disk. Its
// facts stay in one local file, so later ideas are still compared with it.
export function rememberEpisode(projects,id,file){
 const made=facts(path.join(projects,id),id);
 if(!made?.finishedAt)return false;
 atomic(file,[...remembered(file).filter(e=>e.id!==id),made]);
 return true;
}

// Episodes on this Mac, finished ones that were deleted, and videos that only
// the channel still has. A posted episode is not listed twice.
export function episodeIndex(projects,videos=[],memory=null){
 const live=fs.existsSync(projects)?fs.readdirSync(projects,{withFileTypes:true})
  .filter(e=>e.isDirectory()&&e.name.startsWith('AUTO-')).flatMap(e=>episode(path.join(projects,e.name),e.name)??[]):[];
 let gone=[];
 try{gone=remembered(memory).filter(e=>!live.some(x=>x.id===e.id)).map(e=>compare(e,'gone'))}catch{/* An unreadable file only costs this comparison. */}
 const online=new Set(),made=[...live,...gone].map(e=>{
  const video=postedVideo({title:e.title,status:{updatedAt:e.finishedAt}},videos);
  if(!video)return e;
  online.add(video.id);
  return {...e,state:'online'};
 });
 return [...made,...videos.filter(v=>v.title&&!online.has(v.id))
  .map(v=>({id:null,title:v.title,state:'online',names:[words(v.title)],script:new Set(),links:new Set()}))];
}

export function findOverlap({titles,links=[]},index){
 const counts=new Map();
 for(const t of titles)for(const w of words(t))counts.set(w,(counts.get(w)??0)+1);
 // Several headlines about one event: keep the words that most of them use.
 const keys=[...counts].filter(([,n])=>n>=titles.length/2).map(([w])=>w);
 const own=links.map(link).filter(Boolean);
 return index.flatMap(e=>{
  const name=Math.max(0,...e.names.map(n=>{const k=shared(keys,n);return k>=3?k/keys.length:0}));
  // A short typed topic, such as “rare earths”, has no third word to match.
  const short=keys.length===2&&e.names.some(n=>shared(keys,n)===2);
  const told=shared(keys,e.script),part=told>=4?told/keys.length:0;
  const level=name>=.6?'same':part>=.6||short||own.some(l=>e.links.has(l))?'part':null;
  return level?[{id:e.id,title:e.title,state:e.state,level,weight:Math.max(name,part)}]:[];
 }).sort((a,b)=>Number(b.level==='same')-Number(a.level==='same')||b.weight-a.weight).slice(0,3)
  .map(({weight,...e})=>e);
}
