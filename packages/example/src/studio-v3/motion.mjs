// Shared deterministic frame evaluation: compositor and QA use identical motion.
export const clamp01=x=>Math.max(0,Math.min(1,x));
export const ease=x=>{const t=clamp01(x);return t*t*(3-2*t)};
export const lerp=(a,b,t)=>a+(b-a)*t;
export function progress(frame,a){return ease((frame-a.at)/Math.max(1,a.frames))}
export function actorState(actor,actions,frame){
 let s={...actor,opacity:1};
 for(const a of actions.filter(a=>a.role===actor.role)){
  if(a.kind==='enter'&&frame<a.at){s.opacity=0;continue}
  if(frame<a.at)continue;
  const t=progress(frame,a);
  if(a.kind==='enter'){s.x=lerp(a.fromX,actor.x,t);s.opacity=t}
  if(a.kind==='exit'){s.x=lerp(a.fromX,a.toX,t);s.opacity=1-t}
  if(a.kind==='walk'){s.x=lerp(a.fromX,a.toX,t);s.ground=lerp(a.fromGround,a.toGround,t);s.art=frame<a.at+a.frames?a.art[Math.floor((frame-a.at)/a.cycleFrames)%a.art.length]:a.endArt}
  if(a.kind==='pose'||a.kind==='interaction')s.art=a.art;
 }return s;
}
export function actorBox(s){
 const a=s.art,k=s.height*1080/a.visibleHeight,anchor=s.flip?a.width-a.anchorX:a.anchorX;
 const contact=a.contactX===undefined||a.contactY===undefined?null:{x:s.x*1920+((s.flip?a.width-a.contactX:a.contactX)-anchor)*k,y:s.ground*1080+(a.contactY-a.anchorY)*k};
 return {left:s.x*1920-anchor*k,top:s.ground*1080-a.anchorY*k,width:a.width*k,height:a.height*k,contact,
 visibleLeft:s.x*1920+((s.flip?a.width-a.right:a.left)-anchor)*k,visibleRight:s.x*1920+((s.flip?a.width-a.left:a.right)-anchor)*k,
 visibleTop:s.ground*1080+(a.top-a.anchorY)*k,visibleBottom:s.ground*1080+(a.bottom-a.anchorY)*k};
}
export function propState(prop,index,actions,frame,actors=[]){
 let s={...prop,opacity:frame>=prop.atFrame?1:0,scale:1};
 for(const a of actions.filter(a=>a.prop===index)){
  if(a.kind==='prop-reveal'){const t=progress(frame,a);s.opacity=frame<a.at?0:1;s.scale=lerp(.92,1,t)}
  if(a.kind==='prop-transfer'&&frame>=a.at){const t=progress(frame,a);s.x=lerp(a.fromX,a.toX,t);s.y=lerp(a.fromY,a.toY,t)}
  if(a.kind==='interaction'){const t=progress(frame,a);s.x=lerp(a.fromX,a.toX,t);s.y=lerp(a.fromY,a.toY,t)}
 }
 if(prop.heldBy){
  const actor=actorState(actors.find(a=>a.role===prop.heldBy),actions,frame);
  const box=actorBox(actor),art=actor.art;
  // Grip coordinates refer to the original unflipped PNG, including padding.
  const u=art.grip.x/art.width;
  s.x=(box.left+(actor.flip?1-u:u)*box.width)/1920-prop.width/2;
  s.y=(box.top+art.grip.y/art.height*box.height)/1080-prop.height/2;
  s.opacity*=actor.opacity;
  s.scale=1;
 }
 return s;
}
export function mapOpacity(overlay,index,actions,frame){const a=actions.find(a=>a.kind==='map-reveal'&&a.overlay===index);return overlay.opacity*(a?progress(frame,a):1)}
export function headlineOpacity(actions,frame){const a=actions.find(a=>a.kind==='headline');return a?progress(frame,a):1}
export function cameraState(base,actions,frame){
 let s={...base};for(const a of actions.filter(a=>a.kind==='reframe'))if(frame>=a.at){const t=progress(frame,a);s={scale:lerp(a.from.scale,a.to.scale,t),x:lerp(a.from.x,a.to.x,t),y:lerp(a.from.y,a.to.y,t)}}return s;
}
