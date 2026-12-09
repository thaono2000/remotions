import {assetIndex,resolveAsset} from './core.mjs';

// Visual-only diagnostic, not an approved narration or episode.
export function smokeTimeline(registry){
  const index=assetIndex(registry),assets=new Map();
  function use(id,kinds){const a=resolveAsset(index,id,kinds);assets.set(a.id,{id:a.id,path:a.path,sha256:a.sha256});return a}
  const bg=use('bg_london_dockyard',['background']);
  const brit=use('british_wwi_officer_meme_character',['character-cutout']);
  const skeptical=use('skeptical_british_wwi_officer_cartoon',['character-cutout']);
  const german=use('germany_idle',['character-cutout']);
  const pointing=use('germany_point',['character-cutout']);
  function actor(role,a,pose,x,label,atFrame){return {role,path:a.path,width:a.width,heightPx:a.height,x,ground:.94,height:.65,enterFrames:0,flip:false,label,pose:{path:pose.path,width:pose.width,height:pose.height,atFrame}}}
  const beat={id:'visual-smoke',from:0,duration:90,meaning:'Verify real artwork loads and approved identities change pose',background:bg.path,camera:{scale:1,x:0,y:0},actors:[actor('britain',brit,skeptical,.24,'BRITAIN',30),actor('germany',german,pointing,.76,'GERMANY',60)],overlays:[],props:[],title:'EUROPE, 1914'};
  return {schemaVersion:1,episode:'STUDIO_VISUAL_SMOKE',fps:30,width:1920,height:1080,duration:90,scenes:[{id:'SMOKE',from:0,duration:90,beats:[beat],audio:[]}],assets:[...assets.values()]};
}
