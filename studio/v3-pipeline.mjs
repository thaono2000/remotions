// Pre-render only complete scenes. The full episode still goes through the
// normal storyboard review, repair, cache verification and final audio mux.
import path from 'node:path';
import {PassThrough} from 'node:stream';
import {sceneSession} from './v3-ready.mjs';
import {limitReached} from './ai-limits.mjs';
import {castOf} from './v3-acting.mjs';
import {compileDraft,markChapters} from './v3-rehearsal.mjs';
import {respellAnchors,scriptWords,unnumbered} from './factory-core.mjs';
import {checkEnding} from './v3-director.mjs';
import {atomic} from './v3-cache.mjs';
import {timed} from './v3-timing.mjs';

export function sceneJobs(draft,plans) {
  if (plans) return plans.map(plan => ({plan,groups:plan.groups,art:castOf(plan)}));
  return draft.scenes.map(plan => {
    const art=new Set();
    for(const group of plan.groups) for(const beat of group.beats) {
      art.add(beat.background);
      for(const item of [...(beat.actors??[]),...(beat.props??[]),...(beat.overlays??[]),...beat.motion.actions]) {
        for(const id of [item.asset,item.pose?.asset,item.endAsset,...(item.assets??[])]) if(id) art.add(id);
      }
    }
    return {plan,groups:plan.groups.map(g=>g.id),art:[...art]};
  });
}

// A requested pose can depend on a new idle. Give the reference at least
// the priority of its earliest consumer, without changing the saved draft.
export function drawingOrder(assets,jobs) {
  const byId=new Map(assets.map(a=>[a.id,a])),rank=new Map();
  for(const [i,job] of jobs.entries()) for(let id of job.art) {
    while(byId.has(id)&&!rank.has(id)) {
      rank.set(id,i);
      id=byId.get(id).referenceId;
    }
  }
  return [...assets].sort((a,b)=>(rank.get(a.id)??jobs.length)-(rank.get(b.id)??jobs.length));
}

export function earlyScenes({project,folder,draft,jobs,parallel,direct,measure,looks,narrating}) {
  const {script,sources}=draft,order=jobs.map(j=>j.plan.id),pending=[...jobs];
  const audio=Object.create(null),heard=Object.create(null),words=Object.create(null);
  const byId=new Map(script.groups.map(g=>[g.id,g])),index=new Map();
  const session=sceneSession(narrating),groups=new PassThrough({objectMode:true});
  const running=new Set();
  let failure,shots=0;
  const progress={aligned:0,compiled:0,cached:0,painted:0,total:jobs.length};
  const started=Date.now();
  const report=()=>atomic(path.join(folder,'early-render.json'),{...progress,elapsedSeconds:Math.round((Date.now()-started)/1000)});
  report();
  const controller=new AbortController();
  const stop=e=>{
    if(!failure||limitReached(e))failure=e;
    controller.abort();
  };
  const painting=session.warm({project:project.id,order,groups,onCached:(ids,painted)=>{
    progress.firstCachedSeconds??=Math.round((Date.now()-started)/1000);
    progress.cached+=ids.length;
    progress.painted+=painted.length;
    report();
  }}).catch(stop);

  async function prepare({plan,groups:ids}) {
    const own=ids.map(id=>byId.get(id));
    const scenes=draft.plans?await direct({
      plans:[plan],firstSceneId:order[0],index,words,audio,looks,parallel:1,
      stills:(timeline,frames)=>session.stills(timeline,frames,path.join(folder,'acting/early-'+(++shots)))
    }).scenes():[plan];
    if(failure)return;
    // A cut with invalid spoken anchors needs the episode repair path.
    // Never paint an estimate or change words to make it fit.
    let timeline;
    try {
      const selected=unnumbered(respellAnchors(scenes,words,heard),script.story?.theories);
      ({timeline}=compileDraft({draft:{scenes:selected,script:{groups:own},sources},words,audio,index,
        project,measure:ids=>measure(ids,index),looks,opening:plan.id===order[0],activity:false}));
      markChapters(timeline,script);
    } catch(e) {
      console.warn('Defer '+plan.id+' to full storyboard checks: '+e.message);
      return;
    }
    groups.write({plan:timeline,audio});
    progress.compiled++;
    report();
  }

  function pump() {
    while(!failure && running.size<parallel) {
      const i=pending.findIndex(job=>job.groups.every(id=>words[id]) &&
        job.art.every(id=>index.has(id)&&(!draft.plans||Object.hasOwn(looks,id))));
      if(i<0)return;
      const [job]=pending.splice(i,1);
      const work=timed(folder,'early:'+job.plan.id,()=>prepare(job)).catch(stop)
        .finally(()=>{running.delete(work);pump()});
      running.add(work);
    }
  }
  return {
    stop,signal:controller.signal,
    pictures(records) {
      if(failure)throw failure;
      for(const a of records)index.set(a.id,a);
      pump();
    },
    speech(id,track,timestamps,blocked) {
      if(failure)throw failure;
      heard[id]=timestamps;
      progress.aligned++;
      report();
      if(blocked || (id===script.groups.at(-1).id && checkEnding(script,heard).blocking))return;
      audio[id]=track;
      words[id]=scriptWords(byId.get(id).en,timestamps);
      pump();
    },
    async finish() {
      try {
        while(running.size)await Promise.all(running);
        groups.end();
        await painting;
        if(failure)throw failure;
      } finally {await session.close()}
    }
  };
}
