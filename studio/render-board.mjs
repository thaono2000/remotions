import {articlePublisher} from './news.mjs';
import {insist} from './core.mjs';

// Only pass catalog articles to the existing V3 research input. Other evidence stays in Trending.
export function topicLeads(topic){
 const links=new Set();
 for(const a of topic.evidence??topic.articles??[topic]){
  try{
   const u=new URL(a.url);
   if(u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=2000&&articlePublisher(u))links.add(u.href);
  }catch{/* Ineligible evidence remains available for manual review. */}
  if(links.size===5)break;
 }
 return [...links];
}
// Shared by a new video and by research done ahead, so both name a topic alike.
export const topicKeyword=item=>[item.title,item.period].filter(Boolean).join(' — ').slice(0,300);
export function trendingBrief(input,research){
 const {topicId,feed,feedIndex,keyword}=input;
 const item=topicId?research.topics.find(t=>t.id===topicId):
  ['news','trends'].includes(feed)&&Number.isInteger(feedIndex)&&research.feeds[feed]?.items[feedIndex];
 insist(item&&(topicId?topicKeyword(item):item.title.slice(0,300))===keyword,'Chủ đề đã thay đổi. Mở lại trang Đề tài để chọn tin.');
 const links=topicLeads(item);
 if(!links.length)return null;
 return {title:keyword,links,archive:[],angle:item.content?.slice(0,500)||keyword,
  hook:item.hook?.slice(0,500)||keyword,character:'Chọn nhân vật phù hợp với chủ đề đã kiểm chứng.',
  historyQuery:[keyword,item.period].filter(Boolean).join(' ').slice(0,500)};
}

// Read-only view. Never change the review package or infer approval from an image.
export function recordStages(stages,chunk,now=Date.now()){
 const lines=chunk.split(/\r?\n/);
 const tail=lines.pop();
 for(const line of lines){
  const stage=/^(CREATED|PREFLIGHT|RESEARCH|WRITING|SCRIPT_REPAIR|SCRIPT_READY|ASSETS_AND_VOICE|VOICE_REPAIR|ALIGNMENT|DIRECTOR_QA|ALIGNMENT_REPAIR|REVIEW_RENDER|RENDER_REPAIR|REVIEW_READY|REVISING|PRODUCING|COMPLETED|BLOCKED): /.exec(line)?.[1];
  if(stage)stages.push({stage,at:now});
 }
 return tail.slice(-2048);
}
export function boardSnapshot(d,worker,job,plan){
 const r=d.review,stage=d.status.stage,active=worker.running&&worker.id===d.id;
 const source=r||d.draft,script=new Map((source?.script?.groups??[]).map(g=>[g.id,g]));
 const final=r&&d.output?.fingerprint===r.fingerprint&&d.output?.files?.find(x=>/\.mp4$/i.test(x.path));
 const preview=r?.media.find(x=>/\.mp4$/i.test(x.path));
 const qa=r?.directorQA??d.directorQA;
 const timings=new Map((plan?.scenes??[]).map(s=>[s.id,s]));
 const scenes=(d.draft?.scenes??[]).map(s=>{
  const timed=timings.get(s.id),first=s.groups[0]?.beats?.[0];
  const still=r?.media.find(x=>x.label==='Actual scene '+s.id);
  const issues=(qa?.issues??[]).filter(x=>x.scene===s.id).map(x=>x.message);
  for(const b of r?.motionReport?.beats??[])if(b.scene===s.id)issues.push(...b.layoutWarnings??[]);
  return {id:s.id,title:timed?.beats?.[0]?.title||first?.title||first?.meaning?.split(/(?<=[.!?])\s/)[0].slice(0,90)||s.id,
   start:timed?timed.from/plan.fps:null,end:timed?(timed.from+timed.duration)/plan.fps:null,
   groups:s.groups.map(g=>script.get(g.id)).filter(Boolean),issues,
   beats:(timed?.beats??s.groups.flatMap(g=>g.beats)).map(b=>b.meaning).filter(Boolean),
   still:still?.path,media:final?'final':preview?'preview':'waiting'};
 });
 // Only anchored renderer messages belonging to this run may identify the current scene.
 const here=job?.episode===d.id&&(active?job.status==='running'&&Date.parse(job.started)<=Date.parse(worker.startedAt):
   !job.finished||Date.parse(job.finished)>=Date.parse(d.status.updatedAt));
 const log=here?job.log:'';
 const stages=here?job.stages??[]:[];
 const rendering=stage==='PRODUCING'||stage==='REVIEW_RENDER'||stage==='RENDER_REPAIR';
 let current=null;
 if(active&&here&&rendering){
  for(const line of log.split(/\r?\n/).slice(0,-1)){
   if(line.startsWith('RENDER_REPAIR:')){current=null;for(const s of scenes)s.media='waiting'}
   const m=/^(Verified scene cache hit |Rendering scene )([\w-]+)( @ (?:0.5|1)x)?$/.exec(line);
   const s=m&&scenes.find(s=>s.id===m[2]);
   if(!s)continue;
   if(m[1].startsWith('Verified'))s.media='cache';
   else{
    if(current)current.media='built';
    current=s;
    s.media='rendering';
   }
  }
 }
 return {id:d.id,title:source?.title||d.request.keyword,stage,message:d.status.message,updated:d.status.updatedAt,
  active,started:active?worker.startedAt:here?job.started:null,finished:!active&&here?job.finished:null,
  scenes,log,stages,summary:source?.summary,sources:source?.sources??[],qa,renderQA:r?.renderQA,
  error:d.reviewError||d.outputError||(stage==='BLOCKED'?d.status.message:null),
  draftHash:d.draftHash,review:r?.fingerprint,approved:d.approved,preview:preview?.path,final:final?.path};
}
