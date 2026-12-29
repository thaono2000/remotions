import fs from 'node:fs';
import path from 'node:path';
import {insist} from './core.mjs';
import {phaseStarts} from './v3-story.mjs';
import {captionWords} from './factory-core.mjs';
import {run} from './factory-providers.mjs';
import {photoCredits} from './v3-photos.mjs';
const time=ms=>{const h=Math.floor(ms/3600000),m=Math.floor(ms/60000)%60,s=Math.floor(ms/1000)%60;return [h,m,s].map(v=>String(v).padStart(2,'0')).join(':')+','+String(ms%1000).padStart(3,'0')};
export function subtitles(plan,words){
 const cues=[];let prev=0;
 for(const s of plan.scenes)for(const a of s.audio){
  const base=(s.from+a.from)/30,end=base+a.duration/30,list=words[a.id];insist(Array.isArray(list)&&list.length,'Missing subtitle word timestamps');
  let batch=[];
  const flush=()=>{if(!batch.length)return;const start=Math.max(prev,Math.round((base+batch[0].start)*1000)),stop=Math.min(Math.round(end*1000),Math.round((base+batch[batch.length-1].end)*1000));const text=batch.map(w=>w.word.trim()).join(' ').replace(/\s+/g,' ').replace(/[<>]/g,'').trim();if(stop>start&&text){cues.push({start,stop,text});prev=stop}batch=[]};
  for(const w of list){insist(typeof w.word==='string'&&Number.isFinite(w.start)&&Number.isFinite(w.end)&&w.start>=0&&w.end>=w.start,'Invalid subtitle timestamp');
   if(batch.length&&(batch.length>=11||w.end-batch[0].start>4.8||batch.map(x=>x.word).join('').length+w.word.length>80))flush();batch.push(w);
   // A new sentence starts a new line, unless the last one was only a word or two.
   if(batch.length>2&&/[.?!]$/.test(w.word))flush();
  }flush();
 }
 insist(cues.length,'No subtitle cues');return cues.map((c,i)=>(i+1)+'\n'+time(c.start)+' --> '+time(c.stop)+'\n'+c.text+'\n').join('\n');
}
const stamp=f=>{const s=Math.floor(f/30);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
export function chapters(plan,story=null){
 const candidates=story?phaseStarts(plan,story):plan.scenes.map(s=>({
  from:s.from,title:s.beats[0].title||s.beats[0].meaning||s.id
 }));
 const result=[];
 let last=-300;
 for(const {from,title} of candidates){
  if(from-last<300||plan.duration-from<300)continue;
  result.push(stamp(from).padStart(5,'0')+' '+title.replace(/\s+/g,' ').trim().slice(0,70));
  last=from;
 }
 if(result.length<3&&story)return chapters(plan);
 return result.length>=3?result.join('\n')+'\n':'';
}
// Link each cited article to the sections using it. Unused material stays
// visible for audit without appearing in the list of script citations.
export function sourceNotes(d,plan){
 const starts=new Map();
 for(const scene of plan.scenes)for(const audio of scene.audio)starts.set(audio.id,stamp(scene.from+audio.from));
 const cited=[],background=[];
 for(const s of d.sources){
  const refs=d.script.groups.filter(g=>g.sourceIds.includes(s.id)).map(g=>[starts.get(g.id),g.id].filter(Boolean).join(' '));
  const credit=s.originDomain&&s.originDomain!==s.publisherDomain?' · Original reporting by '+s.originDomain:'';
  const lines=['- '+s.id+' · '+s.publisher+credit+' — '+s.title,'  <'+s.url+'>',
   '  Published '+(s.publicationDate||'unknown')+' · Event '+s.eventDate+' · Observed '+s.observedAt,
   '  '+(s.verification?.status||'No recorded verdict')+' — '+s.note];
  if(refs.length)lines.push('  Used in '+refs.join(', '));
  (refs.length?cited:background).push(lines.join('  \n'));
 }
 return ['# Script citations',...cited,...(background.length?['## Other reviewed material',...background]:[])].join('\n\n')+'\n';
}
// Viewers read here as well that a theory is only a theory.
// Whoever took a photo is named where the video is published, as its licence asks.
// The narration names few sources aloud, so the ones it rests on are listed here.
// YouTube takes 5000 characters without angle brackets; SOURCES.md has them all.
export function publicSources(d,room=2600){
 const used=(d.sources??[]).filter(s=>d.script.groups?.some(g=>g.sourceIds?.includes(s.id))),lines=[];
 for(const s of used){const line='- '+s.publisher+': '+String(s.title).replace(/[<>]/g,'').slice(0,110)+' '+s.url;if(line.length+1>room)break;room-=line.length+1;lines.push(line)}
 return lines.length?'\n\nSources:\n'+lines.join('\n'):'';
}
export const publicDescription=(d,photos=[])=>d.description+publicSources(d)+(photos.length?'\n\nPhotos:\n'+photoCredits(photos):'')+(d.script.story?.theories?'\n\nThe facts in this video come from published sources. The theories are labelled as theories, not established facts.':'');
export function exportDraft(plan,words,d,video,out,record,photos=[]){
 fs.mkdirSync(out,{recursive:true});
 const captions=path.join(out,'SUBTITLES_EN.srt'),chapter=path.join(out,'CHAPTERS.txt'),meta=path.join(out,'TITLE_DESCRIPTION.md'),source=path.join(out,'SOURCES.md'),thumb=path.join(out,'THUMBNAIL.png');
 const timestamps=chapters(plan,d.script.story);
 fs.writeFileSync(captions,subtitles(plan,Object.fromEntries(d.script.groups.map(g=>[g.id,captionWords(g.en,words[g.id])]))));
 fs.writeFileSync(chapter,timestamps||'No valid automatic YouTube chapters (need at least three sections of 10s or more).\n');
 fs.writeFileSync(meta,'# '+d.title+'\n\n'+publicDescription(d,photos)+'\n\nThumbnail concept: '+d.thumbnailConcept+'\n\n'+timestamps);
 fs.writeFileSync(source,sourceNotes(d,plan)+(photos.length?'\n## Photos\n\n'+photoCredits(photos)+'\n':''));
 // Select a readable title/pose from actual rendered footage. No invented art.
 const candidates=plan.scenes.flatMap(s=>s.beats.map(b=>({s,b}))).filter(({b})=>b.title&&b.duration>=45);
 const chosen=candidates.find(({b})=>b.actors.length>0)||candidates[0]||{s:plan.scenes[0],b:plan.scenes[0].beats[0]};
 const frame=chosen.s.from+chosen.b.from+chosen.b.duration-1;
 run('ffmpeg',['-v','error','-y','-ss',(frame/30).toFixed(6),'-i',video,'-frames:v','1','-vf','scale=1280:720:flags=lanczos','-threads','1',thumb]);
 insist(fs.statSync(thumb).size>0,'Missing frame-derived thumbnail');
 return [record(thumb,'Frame-derived thumbnail 1280×720'),record(captions,'English subtitles — measured ASR'),record(chapter,'Chapters'),record(meta,'Title and description'),record(source,'Sources')];
}
export function exportFinal(review,root,out,qa,record){
 const files=[];for(const r of review.media.filter(x=>/\/factory-publish\//.test(x.path))){
  const src=path.join(root,r.path),dest=path.join(out,path.basename(src));fs.copyFileSync(src,dest);files.push(record(dest,r.label));
 }
 const p=path.join(out,'QA_REPORT.json');fs.writeFileSync(p,JSON.stringify(qa,null,2)+'\n');files.push(record(p,'Technical and motion QA'));return files;
}
