import {insist,safeId} from './core.mjs';
import {validateStory,validateTheories} from './v3-story.mjs';
import {validateDraft} from './factory-core.mjs';
const clone=x=>JSON.parse(JSON.stringify(x));
const only=(x,keys)=>insist(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>keys.includes(k)),'Unexpected revision field');
export function applyRevision(d,patch,catalog,claims=null){
 only(patch,['explanation','groups','visualGroups','assets','addAssets','metadata','story']);
 insist(typeof patch.explanation==='string'&&patch.explanation.trim()&&patch.explanation.length<=20000,'Missing revision explanation');
 const next=clone(d),before=JSON.stringify(d),changed={groups:[],visualGroups:[],assets:[],metadata:[]};
 const byGroup=new Map(next.script.groups.map(g=>[g.id,g])),visuals=new Map(next.scenes.flatMap(s=>s.groups.map(g=>[g.id,g])));
 const seen=new Set();
 for(const g of patch.groups??[]){
  only(g,['id','vi','en','direction','sourceIds']);safeId(g.id);insist(byGroup.has(g.id)&&!seen.has(g.id),'Unknown or duplicate revision group');seen.add(g.id);
  const old=byGroup.get(g.id);if(g.en!==undefined&&g.en!==old.en)insist((patch.visualGroups??[]).some(v=>v.id===g.id),'Changed spoken text needs corresponding visual group');
  Object.assign(old,g);changed.groups.push(g.id);
 }
 seen.clear();
 for(const g of patch.visualGroups??[]){only(g,['id','beats']);insist(visuals.has(g.id)&&!seen.has(g.id)&&Array.isArray(g.beats),'Unknown or duplicate visual group');seen.add(g.id);visuals.get(g.id).beats=g.beats;changed.visualGroups.push(g.id)}
 const assetMap=new Map(next.assets.map(a=>[a.id,a]));seen.clear();
 for(const a of patch.assets??[]){only(a,['id','prompt']);insist(assetMap.has(a.id)&&!seen.has(a.id),'Can only revise episode-owned generated assets; never overwrite shared artwork');seen.add(a.id);
  insist(typeof a.prompt==='string'&&a.prompt.trim()&&a.prompt!==assetMap.get(a.id).prompt,'Supply actual corrected prompt');assetMap.get(a.id).prompt=a.prompt;changed.assets.push(a.id)}
 for(const a of patch.addAssets??[]){insist(!assetMap.has(a.id)&&!catalog.some(x=>x.id===a.id),'New asset ID collides');next.assets.push(a);assetMap.set(a.id,a);changed.assets.push(a.id)}
 if(patch.metadata){only(patch.metadata,['title','summary','description','thumbnailConcept']);for(const [k,v] of Object.entries(patch.metadata)){next[k]=v;changed.metadata.push(k)}}
 if(patch.story!==undefined){
  insist(d.script.story&&patch.story?.phases?.length===d.script.story.phases.length,'Keep existing story structure');
  next.script.story=patch.story;
  changed.metadata.push('story');
 }
 validateStory(next.script);
 if(d.script.story?.theories)validateTheories(next.script,{claims});
 insist(before!==JSON.stringify(next),'No actual revision changes');validateDraft(next,catalog);
 return {draft:next,changed,explanation:patch.explanation};
}
