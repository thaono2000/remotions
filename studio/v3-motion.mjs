import {insist,resolveAsset} from './core.mjs';
import {tokens} from './factory-core.mjs';
import {actorState,actorBox,propState,cameraState,handPoint,panelSize} from '../packages/example/src/studio-v3/motion.mjs';
import {openStage,stageKinds,stageProblems,holdProblems,fitCamera,clearStamps,MOODS} from './v3-stage.mjs';
export const TEMPLATES=['signature','dialogue','reaction','news','data','map','timeline','analogy','conflict','movement','explain','flow','stage'];
export const panelKinds=['card','data-bars','timeline-steps','flow-map'];
const semantic=new Set(['enter','exit','walk','pose','prop-reveal','prop-transfer','interaction','map-reveal','headline',...panelKinds,...stageKinds]);
const continuous=new Set(['enter','exit','walk','prop-reveal','prop-transfer','interaction','map-reveal','headline',...panelKinds,...stageKinds]);
const num=(v,min,max,label)=>{insist(Number.isFinite(v)&&v>=min&&v<=max,'Invalid '+label);return v};
const idx=(v,arr,label)=>{insist(Number.isInteger(v)&&v>=0&&v<arr.length,'Invalid '+label);return v};
export function alphaAnchor(raw,w,h,id=''){
 insist(raw.length===w*h*4,'RGBA length mismatch');
 let left=w,right=-1,top=h,bottom=-1,visible=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(raw[(y*w+x)*4+3]>=128){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);visible++}
 insist(visible>w*h*.01&&left>0&&top>0&&right<w-1&&bottom<h-1,'Character cutout empty or touches canvas boundary'+(id&&': '+id));
 let fl=w,fr=-1;
 for(let y=Math.max(top,bottom-Math.max(1,Math.ceil((bottom-top+1)*.075)));y<=bottom;y++)for(let x=left;x<=right;x++)if(raw[(y*w+x)*4+3]>=128){fl=Math.min(fl,x);fr=Math.max(fr,x)}
 return {left,right:right+1,top,bottom:bottom+1,anchorX:(fl+fr+1)/2,anchorY:bottom+1,visibleHeight:bottom-top+1,method:'alpha-foot-band-heuristic'};
}
export function productionAnchor(anchor,w,h,alignment){
 if(!alignment)return anchor;
 const x=alignment.offsetX??0,y=alignment.offsetY??0;insist(Number.isFinite(x)&&Number.isFinite(y),'Invalid registered alignment offset');
 return {...anchor,anchorX:w/2-x,anchorY:h-y,method:'registered-production-alignment'};
}
export function poseAnchor(raw,a,o){
 const id=a.id,m=alphaAnchor(raw,a.width,a.height,id);
  if(o){
   insist(o.sha256===a.sha256,'Manual anchor hash mismatch: '+id);
   if([o.anchorX,o.anchorY,o.visibleHeight].some(x=>x!==undefined)){
    insist([o.anchorX,o.anchorY,o.visibleHeight].every(Number.isFinite),'Incomplete foot anchor: '+id);
    Object.assign(m,{anchorX:o.anchorX,anchorY:o.anchorY,visibleHeight:o.visibleHeight,method:'hash-bound local anatomical anchor'});
   }
   const legacy=o.contactX!==undefined||o.contactY!==undefined;
   const grip=handPoint(o);
   if(legacy||o.grip!==undefined){
    insist(grip&&(!legacy||(o.contactX===grip.x&&o.contactY===grip.y)),'Incomplete or conflicting hand coordinates: '+id);
    const {x,y}=grip;
    // Historic contact coordinates can be fractional. Validate the containing pixel.
    insist(Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<a.width&&y>=0&&y<a.height&&
     raw[(Math.floor(y)*a.width+Math.floor(x))*4+3]>=128,'Grip must be on opaque artwork: '+id);
    m.grip={x,y};
   }
  }
 return o?.anchorX===undefined?productionAnchor(m,a.width,a.height,a.alignment):m;
}
export function phraseFrame(phrase,words,start,duration,wordOffset=0){
 if(phrase===''){insist(wordOffset===0,'Empty phrase cannot have a word offset');return 0}
 insist(typeof phrase==='string'&&phrase.length<=180,'Action requires exact spoken phrase');
 const needle=tokens(phrase);insist(needle.length&&Number.isInteger(wordOffset)&&wordOffset>=0&&wordOffset<needle.length,'Empty phrase or invalid word offset');
 const ts=words.flatMap(w=>tokens(w.word).map(token=>({token,frame:Math.round(w.start*30)-start})));
 const matches=[];for(let i=0;i<=ts.length-needle.length;i++)if(ts[i].frame>=0&&ts[i+needle.length-1].frame<duration&&needle.every((t,j)=>ts[i+j].token===t))matches.push(ts[i+wordOffset].frame);
 insist(matches.length===1,'Action phrase must occur exactly once inside its beat: '+phrase+(matches.length?' (it occurs '+matches.length+' times)':' (it is not spoken there)'));return matches[0];
}
const maxGap=e=>Math.max(0,...e.slice(1).map((v,i)=>v-e[i]));
const PANELS=['headline',...panelKinds,'map-reveal','prop-reveal'];
// Changes of the same person or the same side of an object follow each other.
const track=a=>a.role?'actor:'+a.role:a.kind==='reframe'?'camera':['title','light'].includes(a.kind)?a.kind:'prop:'+a.prop+':'+({tag:'tag','prop-look':'look'}[a.kind]??'place');
// In a mirrored figure the measured left hand is on the right.
const turned=(art,flip)=>flip&&art.hands?{...art,hands:art.hands.map(h=>({...h,side:h.side==='left'?'right':'left'}))}:art;
// A short spoken phrase leaves less room than the writer planned: speed up the
// animation, never the 0.8s reading time that follows it.
export function fitFrames(kind,frames,left){
 if(kind==='pose')return frames;
 const floor=['data-bars','timeline-steps','flow-map'].includes(kind)?18:PANELS.includes(kind)?6:9;
 return Math.min(frames,Math.max(floor,PANELS.includes(kind)?left-24:left-1));
}
// Writers often read x as a left edge or place a panel a little too far out.
// Move only what the checks below would reject, by the smallest amount.
export function fitLayout(board,index,anchors){
 const fitted=JSON.parse(JSON.stringify(board)),edge=[12,1908,12,1068],pad=2;
 const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v)),round=v=>Math.round(v*1e4)/1e4;
 for(const scene of fitted.scenes)for(const group of scene.groups)for(const b of group.beats){
  const actions=b.motion?.actions??[],boxes=[],moves=actions.some(a=>['walk','enter','exit'].includes(a.kind));
  for(const a of b.actors??[]){
   const src=index.get(a.asset);if(!src||![a.x,a.ground,a.height].every(Number.isFinite))continue;
   const ids=[a.asset,...actions.filter(x=>x.role===a.role).flatMap(x=>[x.asset,x.endAsset,...(x.assets??[])])].filter(id=>id&&anchors[id]);
   const extent=()=>{
    const all=ids.map(id=>actorBox({...a,art:{...anchors[id],width:index.get(id).width,height:index.get(id).height}}));
    return {left:Math.min(...all.map(o=>o.visibleLeft)),right:Math.max(...all.map(o=>o.visibleRight)),top:Math.min(...all.map(o=>o.visibleTop)),bottom:Math.max(...all.map(o=>o.visibleBottom))};
   };
   const half=a.height*1080*src.width/src.height/2,center=a.x*1920;let box=ids.length?extent():{left:center,right:center,top:12,bottom:1068};
   const lo=Math.max(half,center-box.left+edge[0],.08*1920),hi=Math.min(1920-half,center-box.right+edge[1],.92*1920);
   if((center<lo||center>hi)&&lo+2*pad<=hi){a.x=round(clamp(center,lo+pad,hi-pad)/1920);box=ids.length?extent():box}
   if(ids.length)boxes.push(box);
  }
  for(const a of actions){
   const card=a.kind==='card';
   if(panelKinds.includes(a.kind)){
    const flow=a.kind==='flow-map',{width:w,height:h}=panelSize(a.kind),[x0,x1,y0,y1]=card?[.06,.67,.18,.60]:flow?[.04,.46,.17,.40]:[.04,.61,.17,.56];
    if(Number.isFinite(a.x))a.x=clamp(a.x,x0,x1);if(Number.isFinite(a.y))a.y=clamp(a.y,y0,y1);
    const x=a.x??(card?.55:flow?.45:.53),y=a.y??(card?.28:flow?.21:.24);
    const covers=x=>boxes.some(o=>Math.max(0,Math.min(o.right,x*1920+w)-Math.max(o.left,x*1920))*Math.max(0,Math.min(o.bottom,y*1080+h)-Math.max(o.top,y*1080))>=.12*(o.right-o.left)*(o.bottom-o.top));
    if(!moves&&covers(x)){
     const free=Array.from({length:60},(_,i)=>round(x0+(x1-x0)*i/59)).filter(v=>!covers(v)).sort((p,q)=>Math.abs(p-x)-Math.abs(q-x))[0];
     if(free!==undefined)a.x=free;
    }
   }
   if(a.kind==='reframe'&&Number.isFinite(a.scale)&&a.scale>1&&a.scale<=1.18&&boxes.length&&!moves){
    // Pan just enough that a push-in never cuts an actor off.
    for(const [key,mid,low,high,min,max] of [['x',960,'left','right',edge[0],edge[1]],['y',540,'top','bottom',edge[2],edge[3]]]){
     const limit=(a.scale-1)*mid,lo=Math.max(-limit,...boxes.map(o=>min-mid-(o[low]-mid)*a.scale)),hi=Math.min(limit,...boxes.map(o=>max-mid-(o[high]-mid)*a.scale)),v=clamp(a[key]??0,-limit,limit);
     if(lo<=hi)a[key]=v<lo?Math.min(hi,lo+1):v>hi?Math.max(lo,hi-1):v;
    }
   }
  }
 }
 return fitted;
}
// opening:false checks a later part of an episode on its own. `looks` holds what
// was measured in the pictures of a stage: standing room, surfaces and objects.
export function compileMotion(plan,board,words,index,anchors,sourceIds=[],{opening=true,looks={}}={}){
 const used=new Map(plan.assets.map(a=>[a.id,a])),sources=new Set(sourceIds),report=[];
 const art=id=>{const a=resolveAsset(index,id,['character-cutout'],true),m=anchors[id];insist(a.alpha&&m&&m.sha256===a.sha256,'Missing verified pose anchor: '+id);
 for(const k of ['anchorX','anchorY','visibleHeight','left','right','top','bottom'])insist(Number.isFinite(m[k]),'Invalid anchor '+id);
 insist(m.visibleHeight>0&&m.anchorX>=0&&m.anchorX<=a.width&&m.anchorY>=0&&m.anchorY<=a.height+Math.ceil(a.height*.05)&&m.left>=0&&m.top>=0&&m.right<=a.width&&m.bottom<=a.height,'Anchor outside artwork');
 used.set(a.id,{id:a.id,path:a.path,sha256:a.sha256});return {path:a.path,width:a.width,height:a.height,...m,identity:a.identity,styleFamily:a.styleFamily,pose:a.pose};};
 const byPath=new Map([...index.values()].map(a=>[a.path,a]));
 const output=JSON.parse(JSON.stringify(plan));let previous=null,staticRun=0;const still=[],problems=[];
 for(let si=0;si<output.scenes.length;si++){
 const scene=output.scenes[si],original=board.scenes[si];let bi=0;
 for(const group of original.groups)for(const b of group.beats){
  const out=scene.beats[bi++],m=b.motion;
  try{
  insist(m&&TEMPLATES.includes(m.template)&&Array.isArray(m.actions)&&m.actions.length<=(m.template==='stage'?60:20),'Missing V3 motion plan: '+out.id);
  const n=out.duration,base=Math.round(b.at*30),actions=[],occupied=new Map(),changes=[];
  const actors=new Map();
  out.actors=out.actors.map((a,i)=>{const src=b.actors[i];insist(!src.pose&&!src.enterFrames,'Use V3 speech-timed actions instead of legacy pose/entrance');const item={...a,art:turned(art(src.asset),a.flip)};actors.set(a.role,item);return item});
  const state=new Map(out.actors.map(a=>[a.role,{x:a.x,ground:a.ground,art:a.art,flip:!!a.flip,visible:true}]));
  const layoutWarnings=new Set(),onStage=m.template==='stage',failed=[];
  // A stage has many parts, so it reports everything that is wrong with it at once.
  const attempt=(a,run)=>{try{return run()}catch(e){if(!onStage||e.constructor!==Error)throw e;failed.push(e.message)}};
  const parsed=m.actions.map((a,i)=>attempt(a,()=>{insist(a&&typeof a.kind==='string'&&(onStage||typeof a.reason==='string'&&a.reason.trim().length>=8&&a.reason.length<=5000),'Every action needs a semantic reason');
   insist(!onStage||!panelKinds.includes(a.kind)&&!['prop-transfer','interaction','headline','walk'].includes(a.kind),a.kind+' does not belong on a stage. Show it with objects, or end the stage and use an ordinary beat');
   const at=phraseFrame(a.phrase,words[group.id],base,n,a.wordOffset??0),frames=fitFrames(a.kind,a.kind==='pose'||a.kind==='reframe'&&a.cut===true?0:Math.round(num(a.seconds??.35,.1,3,'duration')*30),n-Math.max(at,...(a.items??[]).filter(i=>i.phrase).map(i=>phraseFrame(i.phrase,words[group.id],base,n,i.wordOffset??0))));
   insist(at+frames<n,'Action overruns beat: '+out.id+' '+a.kind);return {...a,at,frames,i};
  })).filter(Boolean).sort((a,b)=>a.at-b.at||a.i-b.i);
  const stage=onStage?openStage({out,beat:b,actions:parsed,actors,
   find:id=>{const a=resolveAsset(index,id,['prop','document','vehicle'],true);insist(a.alpha,'Prop requires transparent artwork');used.set(a.id,{id:a.id,path:a.path,sha256:a.sha256});return a},
   look:id=>{const x=looks[id],a=index.get(id);insist(x&&x.sha256===a?.sha256,'This picture was not measured for a stage: '+id);return x},
   pose:id=>looks[id]?.sha256===index.get(id)?.sha256?looks[id]:null}):null;
  if(!stage)out.props.forEach((p,i)=>{
   const asset=byPath.get(p.path),source=b.props?.[i]??{asset:asset?.id};
   insist(asset,'Missing prop metadata: '+p.path);
   const height=p.width*1920*asset.height/asset.width/1080;
   insist(Number(source.floor!==undefined)+Number(source.heldBy!==undefined)+Number(source.insert===true)<=1,'Choose one prop placement: '+out.id);
   if(source.insert!==undefined)insist(typeof source.insert==='boolean','Insert must be boolean');
   if(source.floor!==undefined){
    p.floor=num(source.floor,.3,.98,'prop floor');
    p.y=p.floor-height;
    insist(p.y>=0,'Floor prop is too tall: '+out.id);
    if(height<.20)layoutWarnings.add('Check floor prop scale: '+source.asset);
   }else if(source.heldBy!==undefined){
    insist(actors.has(source.heldBy),'Unknown prop holder: '+source.heldBy);
    p.heldBy=source.heldBy;
    p.height=height;
   }else if(source.insert){
    insist(p.width>=.09&&height>=.09,'Enlarge the object insert: '+out.id);
    p.insert=true;
   }
   if(!p.heldBy&&Math.min(p.width*960,height*540)<36)layoutWarnings.add('Small prop at 540p: '+source.asset);
  });
  const positions=out.props.map(p=>({x:p.x,y:p.y}));let cam={...out.camera};
  if(stage)parsed.forEach((a,i)=>{
   // Quick speech leaves less time before the next change of the same thing.
   const next=parsed.slice(i+1).find(x=>track(x)===track(a));
   if(next&&a.kind!=='pose')a.frames=Math.min(a.frames,Math.max(4,next.at-a.at));
  });
  function occupy(key,a){insist(!occupied.has(key)||occupied.get(key)<=a.at,'Overlapping actions on '+key);occupied.set(key,a.at+Math.max(1,a.frames))}
  for(const a of parsed)attempt(a,()=>{
   const q={kind:a.kind,at:a.at,frames:a.frames,reason:a.reason};
   if(['enter','exit','walk','pose'].includes(a.kind)){
    const actor=actors.get(a.role),s=state.get(a.role);insist(actor&&s,'Unknown action actor');occupy('actor:'+a.role,a);
    const flip=onStage&&a.flip!==undefined?!!a.flip:s.flip,match=id=>{const p=turned(art(id),flip);insist(p.identity===actor.art.identity&&p.styleFamily===actor.art.styleFamily,'Pose identity/family drift');return p};
    if(a.kind==='enter'){insist(!actions.some(x=>x.role===a.role),'Entrance must be first actor action');actions.push({...q,role:a.role,fromX:actor.x});s.visible=true}
    if(a.kind==='exit'){insist(s.visible,'Actor already exited');actions.push({...q,role:a.role,fromX:s.x,toX:s.x});s.visible=false}
    if(a.kind==='pose'){insist(s.visible,'Pose after exit');const p=match(a.asset);insist(p.path!==s.art.path||flip!==s.flip,'No-op pose');actions.push({...q,role:a.role,art:p,...(flip!==s.flip?{flip}:{})});const before={...actor,art:s.art,flip:s.flip};s.art=p;s.flip=flip;
     // The drawn pose holds the object itself, so the separate one goes or returns with it.
     for(const [key,kind] of [['takes','prop-hide'],['puts','prop-reveal']])if(a[key]!==undefined){
      insist(stage&&a.at>0,'takes and puts need a stage and a word after its beginning');
      actions.push({kind,at:a.at-1,frames:1,reason:a.reason,...stage[key](a[key],key==='takes'?before:{...actor,art:p,flip})});
     }}
    if(a.kind==='walk'){insist(s.visible&&Array.isArray(a.assets)&&a.assets.length>=2&&a.assets.length<=4&&new Set(a.assets).size===a.assets.length,'Walk requires distinct actual walk sprites');
     const sprites=a.assets.map(id=>match(id));insist(sprites.every(p=>/^walk/i.test(p.pose??'')),'Walk cannot slide idle poses');const endArt=match(a.endAsset),toX=num(a.toX,.08,.92,'walk x'),toGround=num(a.toGround??s.ground,.3,.98,'walk ground');insist(Math.abs(toX-s.x)>=.035&&Math.abs(toX-s.x)/(a.frames/30)<=.45,'Unnatural walking speed');
     actions.push({...q,role:a.role,fromX:s.x,toX,fromGround:s.ground,toGround,art:sprites,endArt,cycleFrames:5});s.x=toX;s.ground=toGround;s.art=endArt}
   }else if(a.kind==='light'){
    insist(stage,'The light changes only on a stage');insist(MOODS.includes(a.mood),'mood must be one of '+MOODS.join(', '));occupy('light',a);
    insist((actions.findLast(x=>x.kind==='light')?.mood??'day')!==a.mood,'The light is already '+a.mood);actions.push({...q,mood:a.mood});
   }else if(a.kind==='reframe'&&a.closeup!==undefined){
    insist(stage,'A close-up needs a stage');occupy('camera',a);
    const prop=out.props.findIndex(p=>p.id===a.closeup);insist(actors.has(a.closeup)||prop>=0,'Close-up of an unknown person or object: '+a.closeup);
    actions.push({...q,...(a.cut===true?{cut:true}:{}),closeup:actors.has(a.closeup)?{role:a.closeup}:{prop},...(a.tilt?{tilt:num(a.tilt,-4,4,'tilt')}:{}),from:cam,to:cam});cam={scale:2,x:0,y:0};
   }else if(stage&&a.kind!=='reframe'){
    insist(a.kind==='prop-reveal'||stageKinds.includes(a.kind),'Unsupported motion action: '+a.kind);
    occupy(track(a),a);actions.push({...q,...stage.act(a,role=>({...actors.get(role),...state.get(role)}))});
   }else if(a.kind==='interaction'){
    const actor=actors.get(a.role),s=state.get(a.role),pi=idx(a.prop,out.props,'interaction prop'),prop=out.props[pi],asset=byPath.get(prop.path);
    insist(actor&&s?.visible&&asset&&!prop.heldBy&&!prop.floor&&!prop.insert&&prop.atFrame<=a.at,'Interaction requires a visible actor and free prop');
    occupy('actor:'+a.role,a);occupy('prop:'+pi,a);
    const p=art(a.asset);insist(p.identity===actor.art.identity&&p.styleFamily===actor.art.styleFamily,'Pose identity/family drift');const contact=actorBox({...actor,x:s.x,ground:s.ground,art:p}).contact;
    insist(contact,'Interaction requires a measured hand point. Use a static insert in '+out.id+' for '+a.asset);
    const w=prop.width*1920,h=w*asset.height/asset.width,x=(contact.x-w/2)/1920,y=(contact.y-h/2)/1080;
    insist(x>=0&&y>=0&&x<=1-prop.width&&y<=1-h/1080,'Prop cannot reach hand contact point inside frame');
    actions.push({...q,role:a.role,prop:pi,art:p,fromX:positions[pi].x,fromY:positions[pi].y,toX:x,toY:y});
    s.art=p;positions[pi]={x,y};
   }else if(a.kind==='prop-reveal'||a.kind==='prop-transfer'){
    const pi=idx(a.prop,out.props,'prop index');occupy('prop:'+pi,a);const p=positions[pi];
    if(a.kind==='prop-reveal'){insist(!actions.some(x=>x.prop===pi),'Reveal before transfer');actions.push({...q,prop:pi})}
    else{
     const prop=out.props[pi];
     const category=byPath.get(prop.path).category;
     insist(!prop.heldBy&&!prop.floor&&!prop.insert&&category!=='document'&&(m.template!=='analogy'||category==='vehicle'),
      'Fixed prop cannot travel. Use a static insert, floor placement or heldBy: '+out.id);
     if(category!=='vehicle')layoutWarnings.add('Check free prop travel: '+pi);
     insist(prop.atFrame<=a.at,'Transfer hidden prop');const x=num(a.toX,0,1-out.props[pi].width,'prop x'),y=num(a.toY,0,.9,'prop y');insist(Math.hypot(x-p.x,y-p.y)>.025,'No-op transfer');actions.push({...q,prop:pi,fromX:p.x,fromY:p.y,toX:x,toY:y});p.x=x;p.y=y}
   }else if(a.kind==='map-reveal'){const i=idx(a.overlay,out.overlays,'map overlay');occupy('map:'+i,a);insist(out.overlays[i].opacity>0&&!actions.some(x=>x.overlay===i),'Invalid map reveal');actions.push({...q,overlay:i})}
   else if(a.kind==='headline'){insist(out.title&&!actions.some(x=>x.kind==='headline'),'Headline missing/duplicate');actions.push(q)}
   else if(a.kind==='card'){
    insist(typeof a.text==='string'&&a.text.trim()&&a.text.length<=72&&sources.has(a.sourceId),'Card needs short text and reviewed source');
    insist(!actions.some(x=>panelKinds.includes(x.kind)),'One readable information panel per beat');actions.push({...q,text:a.text,sourceId:a.sourceId,x:num(a.x??.55,.06,.67,'card x'),y:num(a.y??.28,.18,.60,'card y')});
   }else if(panelKinds.includes(a.kind)){
    const flow=a.kind==='flow-map',bars=a.kind==='data-bars';
    insist(sources.has(a.sourceId)&&typeof a.heading==='string'&&a.heading.trim()&&a.heading.length<=(flow?24:48),'Data panel requires source and short heading');
    insist(!actions.some(x=>panelKinds.includes(x.kind)),'One readable information panel per beat');
    insist(Array.isArray(a.items)&&a.items.length>=2&&a.items.length<=(flow?4:3),'Invalid panel item count');
    insist(a.frames>=18,'Progressive data reveal requires 0.6s');
    const timed=flow||a.items.some(item=>item.phrase!==undefined||item.wordOffset!==undefined);
    let earliestCue=a.at;
    const items=a.items.map(item=>{
     insist(typeof item.label==='string'&&item.label.trim()&&item.label.length<=(flow?22:28),'Panel label too long');
     const entry={label:item.label};
     if(timed){
      insist(typeof item.phrase==='string'&&item.phrase.trim(),'Every timed item requires an exact spoken phrase');
      entry.at=phraseFrame(item.phrase,words[group.id],base,n,item.wordOffset??0);
      insist(entry.at>=earliestCue,'Panel cues must start at or after the panel and be ordered at least 0.3s apart');
      insist(n-entry.at-a.frames>=24,'Panel item needs 0.8s readable hold: '+out.id);
      earliestCue=entry.at+9;
      changes.push(entry.at,entry.at+a.frames);
     }
     if(bars){
      insist(Number.isFinite(item.value)&&item.value>=0&&item.value<=1e12&&typeof item.display==='string'&&item.display.trim()&&item.display.length<=18,'Invalid sourced bar value/label');
      if(item.countUp===true){
       insist(Number.isSafeInteger(item.value)&&item.display===String(item.value),'Count-up requires an exact plain integer');
       entry.countUp=true;
      }
      return {...entry,value:item.value,display:item.display};
     }
     insist(typeof item.detail==='string'&&item.detail.trim()&&item.detail.length<=(flow?34:62),'Panel detail too long');
     return {...entry,detail:item.detail};
    });
    if(bars)insist(items.some(i=>i.value>0)&&typeof a.unit==='string'&&a.unit.length<=24,'Bar panel requires nonzero scale and unit');
    actions.push({...q,heading:a.heading,sourceId:a.sourceId,items,unit:bars?a.unit:'',
     x:num(a.x??(flow ? .45 : .53),.04,flow ? .46 : .61,'panel x'),y:num(a.y??(flow ? .21 : .24),.17,flow ? .40 : .56,'panel y')});
   }else if(a.kind==='reframe'){occupy('camera',a);const scale=num(a.scale,1,1.18,'camera scale'),x=num(a.x??0,-(scale-1)*960,(scale-1)*960,'camera x'),y=num(a.y??0,-(scale-1)*540,(scale-1)*540,'camera y');insist(Math.max(Math.abs(scale-cam.scale)*960,Math.hypot(x-cam.x,y-cam.y))>=24,'Camera move too small to see in '+out.id+'. Push in to a scale of 1.05 to 1.15; a pan needs a scale above 1');actions.push({...q,...(stage&&a.cut===true?{cut:true}:{}),from:cam,to:{scale,x,y}});cam={scale,x,y}}
   else throw Error('Unsupported motion action: '+a.kind);
   if(['headline',...panelKinds,'map-reveal','prop-reveal','prop-look','tag'].includes(a.kind))insist(n-a.at-a.frames>=24,'Payoff needs 0.8s readable hold: '+out.id);
   if(semantic.has(a.kind))changes.push(a.at,a.at+a.frames);
  });
  if(stage){
   stage.settle();
   const wrong=[...failed,...stage.wrong,...holdProblems(out,actions)],gap=maxGap([0,...changes,n].sort((x,y)=>x-y));
   // Where a hand is missing, nothing can be placed yet.
   if(!holdProblems(out,actions).length){clearStamps(out,actions);wrong.push(...fitCamera(out,actions));wrong.push(...stageProblems(out,actions,stage.bad))}
   if(wrong.length&&gap>126)wrong.push('Nothing changes for '+(gap/30).toFixed(1)+' seconds; 4 are the limit');
   insist(!wrong.length,wrong.join('; '));
  }
  for(const prop of out.props.filter(p=>p.heldBy)){
   const poses=[actors.get(prop.heldBy).art];
   for(const action of actions.filter(a=>a.role===prop.heldBy)){
    if(action.kind==='pose'||action.kind==='interaction')poses.push(action.art);
    if(action.kind==='walk')poses.push(...action.art,action.endArt);
   }
   for(const pose of poses){
    const grip=handPoint(pose);
    insist(grip&&Number.isFinite(grip.x)&&Number.isFinite(grip.y)&&grip.x>=pose.left&&grip.x<pose.right&&grip.y>=pose.top&&grip.y<pose.bottom,
     'No measured grip for '+prop.heldBy+' in '+out.id+'. Use a static insert instead.');
   }
  }
  out.motion={template:m.template,actions,cutReason:m.cutReason??''};
  const signature=JSON.stringify({bg:out.background,title:out.title,actors:out.actors.map(a=>[a.role,a.art.path,a.x,a.ground]),props:out.props.map((p,i)=>{
   if(!p.heldBy)return p;
   const start=propState(p,i,actions,0,out.actors);
   return {...p,x:start.x,y:start.y};
  }),overlays:out.overlays});
  const finalActors=out.actors.map(a=>actorState(a,actions,n-1));
  const endSignature=JSON.stringify({bg:out.background,title:out.title,actors:finalActors.filter(a=>a.opacity>.95).map(a=>[a.role,a.art.path,a.x,a.ground]),props:out.props.map((p,i)=>{const s=propState(p,i,actions,n-1,out.actors);return {...p,x:s.x,y:s.y}}),overlays:out.overlays});
  if(previous)for(const a of out.actors){const old=previous.states.get(a.role);if(previous.bg===out.background&&old?.opacity>.95&&!actions.some(x=>x.kind==='enter'&&x.role===a.role)){const jump=Math.abs(old.x-a.x)>.018||Math.abs(old.ground-a.ground)>.012||Math.abs(old.height-a.height)>.025;insist(!jump||(typeof m.cutReason==='string'&&m.cutReason.trim().length>=12),'Unmotivated actor jump: '+a.role+' '+out.id)}}
  const distinct=signature!==previous?.signature,events=[0,...changes,n].sort((a,b)=>a-b);
  // Keep continuous coverage as telemetry. A timed pose is a real visual
  // change even though it lasts zero frames in the action list.
  let activeFrames=0,cursor=0;
  const spans=actions.filter(a=>continuous.has(a.kind)).flatMap(a=>[
   a.at,...(a.items??[]).filter(item=>item.at!==undefined).map(item=>item.at)
  ].map(at=>({at,end:at+a.frames}))).sort((x,y)=>x.at-y.at);
  for(const {at,end} of spans){
   activeFrames+=Math.max(0,end-Math.max(cursor,at));
   cursor=Math.max(cursor,end);
  }
  const motionCoverage=activeFrames/n,maxIdleFrames=maxGap(events);
  insist(maxIdleFrames<=(stage?126:180),'Static gap over '+(stage?'4':'6')+'s (camera excluded): '+out.id+' lasts '+(n/30).toFixed(1)+'s and '+(events.length>2?'changes only at '+events.slice(1,-1).map(f=>(f/30).toFixed(1)+'s').join(', '):'nothing changes inside it')+'. Split the beat or anchor another pose change or reveal inside the gap');
  if(n>=75&&!changes.some(frame=>frame>0&&frame<n))still.push(out.id+' ('+(n/30).toFixed(1)+'s)');
  if(maxIdleFrames>120)layoutWarnings.add('Long hold. Check pacing against the spoken phrase.');
  if(distinct)staticRun=0;
  if(changes.length){insist(still.length||problems.length||staticRun+Math.min(...changes)<=180,'Static gap across cuts');staticRun=n-Math.max(...changes)}else staticRun+=n;
  insist(still.length||problems.length||staticRun<=180,'Repeated static composition across cuts');
  if(m.template==='signature')insist(actions.some(a=>a.kind==='pose'&&actors.get(a.role)?.art.identity==='news-host'&&/surpris/i.test(a.art.pose??'')&&a.at<90),'Signature needs actual surprised Host pose in first 3s');
  if(m.template==='flow')insist(actions.some(a=>a.kind==='flow-map'),'Flow template requires sourced connections');
  if(m.template==='data')insist(actions.some(a=>a.kind==='data-bars'),'Data template requires animated sourced bars');
  if(m.template==='timeline')insist(actions.some(a=>a.kind==='timeline-steps'),'Timeline template requires staged sourced events');
  if(m.template==='map')insist(actions.some(a=>a.kind==='map-reveal'),'Map template requires a validated map overlay reveal');
  if(m.template==='reaction')insist(actions.some(a=>a.kind==='pose'),'Reaction template requires a real pose change');
  if(m.template==='movement')insist(actions.some(a=>['walk','prop-transfer','interaction'].includes(a.kind)),'Movement requires walking sprites, prop travel or a verified interaction');
  if(m.template==='dialogue'||m.template==='conflict')insist(out.actors.length>=2&&actions.some(a=>a.kind==='pose'),'Dialogue/conflict needs two actual actors and a reaction');
  const rectOverlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
  if(previous?.bg===out.background&&!m.cutReason){
   const moved=out.props.some(p=>p.floor&&previous.props.some(old=>old.floor&&old.path===p.path)&&
    out.props.filter(o=>o.path===p.path&&o.floor).length<=previous.props.filter(o=>o.path===p.path&&o.floor).length&&
    !previous.props.some(old=>old.floor&&old.path===p.path&&Math.abs(old.x-p.x)<.01&&Math.abs(old.floor-p.floor)<.01&&Math.abs(old.width-p.width)<.01));
   if(moved)layoutWarnings.add('Check floor prop continuity or explain the cut.');
  }
  const panelAction=actions.find(a=>panelKinds.includes(a.kind));
  const size=panelAction&&panelSize(panelAction.kind);
  const panelRect=panelAction&&{left:panelAction.x*1920,top:panelAction.y*1080,
   right:panelAction.x*1920+size.width,bottom:panelAction.y*1080+size.height};
  const pictureAction=actions.some(a=>['pose','walk','prop-reveal','prop-transfer','interaction','map-reveal','flow-map'].includes(a.kind));
  if(m.template==='analogy'){
   insist(!panelAction,'Show the analogy with props and reactions. Move the panel to a separate data beat: '+out.id);
   insist(pictureAction||n<75&&(out.actors.length||out.props.length),'Analogy needs a visible object or reaction: '+out.id);
  }
  if(!pictureAction&&n>=75&&(panelAction||actions.some(a=>a.kind==='headline')))layoutWarnings.add('Only text or a panel changes. Check the visual story.');
  // Every frame, not just endpoint: camera, actor bounds, prop placement.
  for(let fr=0;fr<n;fr++){
   const c=cameraState(out.camera,actions,fr),tx=x=>(x-960)*c.scale+960+c.x,ty=y=>(y-540)*c.scale+540+c.y;
   const visibleActors=[];
   for(const a of out.actors){const s=actorState(a,actions,fr);if(s.opacity<.98)continue;const box=actorBox(s),visible={left:tx(box.visibleLeft),right:tx(box.visibleRight),top:ty(box.visibleTop),bottom:ty(box.visibleBottom)};
    visibleActors.push(visible);
    // A close-up leaves out what is not its subject; `fitCamera` keeps that in.
    insist(c.scale>1.2||visible.left>=12&&visible.right<=1908&&visible.top>=12&&visible.bottom<=1068,'Actor clipped: '+out.id+' '+a.role+' frame '+fr);
    const headline=actions.find(x=>x.kind==='headline');if(out.title&&(!headline||fr>=headline.at)&&visible.top<142)layoutWarnings.add('Actor enters title safe area: '+a.role);
    if(panelAction&&fr>=panelAction.at+(panelAction.items?.[0]?.at!==undefined?0:panelAction.frames)){
     const overlap=rectOverlap(visible,panelRect);insist(overlap<.12*(visible.right-visible.left)*(visible.bottom-visible.top),'Information panel obscures actor: '+out.id+' '+a.role);}
   }
   if(!stage)for(let pi=0;pi<out.props.length;pi++){const p=propState(out.props[pi],pi,actions,fr,out.actors);if(p.opacity<=0)continue;const a=byPath.get(p.path);const rect={left:tx(p.x*1920),right:tx((p.x+p.width)*1920),top:ty(p.y*1080),bottom:ty(p.y*1080+p.width*1920*a.height/a.width)};
    insist(rect.left>=0&&rect.right<=1920&&rect.top>=0&&rect.bottom<=1080,'Prop clipped: '+out.id);
    if(p.insert&&visibleActors.some(actor=>rectOverlap(actor,rect)>.10*(actor.right-actor.left)*(actor.bottom-actor.top))){
     layoutWarnings.add('Object insert covers actor: '+pi);
    }
    if(out.title&&rect.top<142)layoutWarnings.add('Prop enters title area: '+pi);
    if(panelAction&&fr>=panelAction.at){
     if(rectOverlap(rect,panelRect)>0)layoutWarnings.add('Panel overlaps prop: '+pi);
    }
   }
  }
  previous={bg:out.background,props:out.props,signature:endSignature,states:new Map(finalActors.map(a=>[a.role,a]))};
  report.push({scene:scene.id,beat:out.id,template:m.template,frames:n,pictureAction,semanticActions:actions.filter(a=>semantic.has(a.kind)).length,meaningfulMotionFrames:activeFrames,motionCoverage,maxIdleFrames,maxStaticFrames:maxIdleFrames,interactions:actions.filter(a=>a.kind==='interaction').length,cutReason:m.cutReason??'',layoutWarnings:[...layoutWarnings]});
  }catch(error){
   // Collect the problems of every beat so one repair can fix them all.
   if(error.constructor!==Error)throw error;
   problems.push(error.message.includes(out.id)?error.message:out.id+': '+error.message);previous=null;staticRun=0;
  }
 }
 }
 if(opening&&board.scenes[0].groups[0].beats[0].motion?.template!=='signature')problems.push('Opening must use signature template');
 if(still.length)problems.push('Beat 2.5s+ needs a timed visual change: '+still.join(', ')+'. An action anchored to the opening words of its beat lands at time zero and does not count. In each listed beat anchor a pose change or reveal to a later phrase, or split the beat.');
 // Name the scenes, so a repair does not rewrite the ones that are fine.
 if(problems.length)throw Object.assign(Error(problems.join(' | ')),{scenes:output.scenes.filter((s,i)=>s.beats.some(b=>problems.some(p=>p.includes(b.id)))||(!i&&problems.some(p=>p.startsWith('Opening ')))).map(s=>s.id)});
 output.assets=[...used.values()];output.motionVersion=3;return {timeline:output,report:{version:3,beatCount:report.length,semanticActions:report.reduce((n,b)=>n+b.semanticActions,0),maxStaticFrames:Math.max(...report.map(b=>b.maxStaticFrames)),beats:report,visualQuality:'Actual MP4 review required; planned motion is not proof of artistic quality'}};
}
