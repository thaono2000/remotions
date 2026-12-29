import {insist,safeId} from './core.mjs';
import {validateStory,validateTheories,validateReward,validateThumbnail} from './v3-story.mjs';
import {validateDraft} from './factory-core.mjs';
import {placeholders} from './v3-plans.mjs';
const clone=x=>JSON.parse(JSON.stringify(x));
const only=(x,keys)=>insist(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>keys.includes(k)),'Unexpected revision field');
export function applyRevision(d,patch,catalog,claims=null){
 only(patch,['explanation','groups',d.plans?'scenes':'visualGroups','assets','addAssets','metadata','story']);
 insist(typeof patch.explanation==='string'&&patch.explanation.trim()&&patch.explanation.length<=20000,'Missing revision explanation');
 const next=clone(d),before=JSON.stringify(d),changed={groups:[],visualGroups:[],assets:[],metadata:[]};
 const byGroup=new Map(next.script.groups.map(g=>[g.id,g])),visuals=new Map(next.scenes.flatMap(s=>s.groups.map(g=>[g.id,g])));
 const seen=new Set();
 for(const g of patch.groups??[]){
  only(g,['id','vi','en','direction','sourceIds']);safeId(g.id);insist(byGroup.has(g.id)&&!seen.has(g.id),'Unknown or duplicate revision group');seen.add(g.id);
  const old=byGroup.get(g.id);if(!d.plans&&g.en!==undefined&&g.en!==old.en)insist((patch.visualGroups??[]).some(v=>v.id===g.id),'Changed spoken text needs corresponding visual group');
  Object.assign(old,g);changed.groups.push(g.id);
 }
 seen.clear();
 for(const g of patch.visualGroups??[]){only(g,['id','beats']);insist(visuals.has(g.id)&&!seen.has(g.id)&&Array.isArray(g.beats),'Unknown or duplicate visual group');seen.add(g.id);visuals.get(g.id).beats=g.beats;changed.visualGroups.push(g.id)}
 seen.clear();
 // The plan of a scene and a note to its director. The beats follow later.
 for(const s of patch.scenes??[]){
  only(s,['id','staging','backgrounds','cast','props','note']);const plan=next.plans.find(p=>p.id===s.id);insist(plan&&!seen.has(s.id),'Unknown or duplicate scene in the revision');seen.add(s.id);
  for(const k of ['staging','backgrounds','cast','props'])if(s[k]!==undefined)plan[k]=s[k];
  if(s.note!==undefined){insist(typeof s.note==='string'&&s.note.trim()&&s.note.length<=2000,'Empty note for '+s.id);plan.notes=[...(plan.notes??[]),s.note.trim()].slice(-6)}
  changed.visualGroups.push(...plan.groups);
 }
 const assetMap=new Map(next.assets.map(a=>[a.id,a]));seen.clear();
 for(const a of patch.assets??[]){only(a,['id','prompt','referenceId']);insist(assetMap.has(a.id)&&!seen.has(a.id),'Can only revise episode-owned generated assets; never overwrite shared artwork');seen.add(a.id);
  const own=assetMap.get(a.id),prompt=a.prompt??own.prompt,referenceId=a.referenceId??own.referenceId;
  insist(typeof prompt==='string'&&prompt.trim()&&(prompt!==own.prompt||referenceId!==own.referenceId),'Supply actual corrected prompt');
  // validateDraft below refuses a missing or later picture. A pose that was drawn after its own person stays with that face.
  const who=id=>(assetMap.get(id)??catalog.find(x=>x.id===id))?.identity;
  insist(own.category!=='character-cutout'||who(own.referenceId)!==own.identity||who(referenceId)===own.identity,'A pose needs a picture of the same person as its reference: '+a.id);
  Object.assign(own,{prompt,referenceId});changed.assets.push(a.id)}
 for(const a of patch.addAssets??[]){insist(!assetMap.has(a.id)&&!catalog.some(x=>x.id===a.id),'New asset ID collides');next.assets.push(a);assetMap.set(a.id,a);changed.assets.push(a.id)}
 if(patch.metadata){
  only(patch.metadata,['title','titleVi','summary','description','thumbnailConcept','thumbnail']);for(const [k,v] of Object.entries(patch.metadata)){next[k]=v;changed.metadata.push(k)}
  const own=patch.metadata.titleVi;insist(own===undefined||typeof own==='string'&&own.trim()&&own.length<=300,'titleVi is the title in one Vietnamese line');
  if(patch.metadata.thumbnail)validateThumbnail(next);
  // The old meaning would describe another title.
  if(own===undefined&&next.title!==d.title)delete next.titleVi;
 }
 if(patch.story!==undefined){
  insist(d.script.story&&patch.story?.phases?.length===d.script.story.phases.length,'Keep existing story structure');
  // The ideas that were weighed stay on the review page unless the patch brings
  // new ones, and keep their reasoning when it only repeats them. A theory that is
  // gone or tells something else is no longer used.
  const {openings,candidates,stakes,price,answer,turns,theories=[]}=d.script.story,reward=stakes?{stakes,price,answer,...(turns?{turns}:{})}:{},kept=id=>theories.some(t=>t.id===id&&patch.story.theories?.some(n=>n.id===id&&n.theory===t.theory));
  const own=patch.story.candidates&&{candidates:patch.story.candidates.map(c=>({...candidates?.find(x=>x.theory===c.theory),...c}))};
  next.script.story={...(openings&&{openings}),...reward,...(candidates&&{candidates:candidates.map(c=>({...c,used:kept(c.used)?c.used:null}))}),...patch.story,...own};
  changed.metadata.push('story');
 }
 if(d.plans)next.scenes=placeholders(next.plans,next.script.story);
 validateStory(next.script);
 if(d.script.story?.theories)validateTheories(next.script,{claims});
 if(d.script.story?.stakes)validateReward(next.script);
 for(const t of next.script.story?.turns??[])insist(next.script.groups.find(g=>g.id===t.group)?.en.includes(t.quote),'Keep this trouble word for word in '+t.group+', or bring a complete story with other turns: '+t.quote);
 insist(before!==JSON.stringify(next),'No actual revision changes');validateDraft(next,catalog);
 return {draft:next,changed,explanation:patch.explanation};
}
