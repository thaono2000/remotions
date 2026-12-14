import React from 'react';
import {AbsoluteFill, Audio, Composition, Img, Sequence, registerRoot, staticFile, useCurrentFrame, getInputProps} from 'remotion';
import {actorState,actorBox,propState,mapOpacity,headlineOpacity,cameraState,progress} from './motion.mjs';
type Art={path:string;width:number;height:number;anchorX:number;anchorY:number;visibleHeight:number;left:number;right:number;top:number;bottom:number};
type Actor={role:string;x:number;ground:number;height:number;flip:boolean;label:string;art:Art};
type Action={kind:string;at:number;frames:number;role?:string;prop?:number;overlay?:number;text?:string;x?:number;y?:number;sourceId?:string;heading?:string;unit?:string;items?:{label:string;value?:number;display?:string;detail?:string}[]};
type Prop={path:string;x:number;y:number;width:number;atFrame:number;heldBy?:string;insert?:boolean};
type Beat={id:string;from:number;duration:number;background:string;title:string;camera:{scale:number;x:number;y:number};actors:Actor[];props:Prop[];overlays:{path:string;opacity:number}[];motion:{template:string;actions:Action[]}};
type Scene={id:string;from:number;duration:number;beats:Beat[];audio:{id:string;from:number;duration:number;path:string}[]};
type Timeline={motionVersion:number;duration:number;fps:number;scenes:Scene[]};
const ActorView:React.FC<{actor:Actor;actions:Action[];frame:number}>=({actor,actions,frame})=>{
 const s=actorState(actor,actions,frame),b=actorBox(s);
 if(s.opacity<=0)return null;
 return <>
  <div style={{position:'absolute',left:s.x*1920-42,top:s.ground*1080-5,width:84,height:12,background:'rgba(12,14,18,.32)',filter:'blur(4px)',borderRadius:'50%',opacity:s.opacity}}/>
  <Img src={staticFile(s.art.path)} style={{position:'absolute',left:b.left,top:b.top,width:b.width,height:b.height,opacity:s.opacity,transform:s.flip?'scaleX(-1)':undefined}}/>
  {s.label&&s.opacity>.95?<div style={{position:'absolute',left:s.x*1920,top:Math.max(128,b.visibleTop-38),transform:'translateX(-50%)',fontFamily:'Arial,sans-serif',fontSize:25,fontWeight:800,color:'#fff5dc',textShadow:'0 2px 5px #111',whiteSpace:'nowrap'}}>{s.label}</div>:null}
 </>;
};
const InformationPanel:React.FC<{action:Action;frame:number}>=({action:a,frame})=>{
 const items=a.items??[],p=progress(frame,a),compact=items.length===3,max=Math.max(1e-12,...items.map(i=>i.value??0));
 return <div style={{position:'absolute',left:(a.x??.53)*1920,top:(a.y??.24)*1080,width:660,height:410,boxSizing:'border-box',padding:'22px 28px',background:'#f5e6c8',border:'4px solid #171c23',borderRadius:10,color:'#222830',fontFamily:'Arial,sans-serif',opacity:p}}>
  <div style={{fontSize:(a.heading?.length??0)>30?25:34,fontWeight:900,marginBottom:compact?4:10,lineHeight:1.1}}>{a.heading}</div>
  {a.kind==='data-bars'?<><div style={{fontSize:compact?20:24,fontWeight:600,color:'#515b60'}}>{a.unit}</div>{items.map((item,i)=>{const delay=i*.12,local=Math.max(0,Math.min(1,(p-delay)/(1-delay)));return <div key={i} style={{marginTop:compact?6:12}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',gap:12,fontSize:(item.label.length+(item.display?.length??0)>30?22:28),fontWeight:750}}><span>{item.label}</span><span style={{fontSize:(item.display?.length??0)>10?24:compact?28:34,fontWeight:900,whiteSpace:'nowrap',fontVariantNumeric:'tabular-nums'}}>{item.display}</span></div><div style={{height:compact?18:26,background:'#d6c7a7',border:'2px solid #292d30'}}><div style={{height:'100%',width:100*(item.value??0)/max*local+'%',background:['#426c82','#b77942','#6b8062'][i]}}/></div></div>})}</>:items.map((item,i)=>{const local=Math.max(0,Math.min(1,(p-i*.18)/(1-i*.18)));return <div key={i} style={{display:'flex',gap:15,alignItems:'flex-start',marginTop:12,opacity:local,transform:'translateX('+(-16*(1-local))+'px)'}}><div style={{width:14,height:14,marginTop:9,background:'#456c80',border:'2px solid #222',borderRadius:'50%',flexShrink:0}}/><div style={{fontSize:25,lineHeight:1.15}}><strong>{item.label}</strong><div style={{fontSize:22}}>{item.detail}</div></div></div>})}
  <div style={{position:'absolute',left:28,bottom:12,fontSize:18,color:'#515b60',fontWeight:650}}>SOURCE {a.sourceId}</div>
 </div>;
};
const BeatView:React.FC<{beat:Beat}>=({beat})=>{
 const frame=useCurrentFrame(),actions=beat.motion.actions,camera=cameraState(beat.camera,actions,frame);
 const drawProp=(p:Prop,i:number)=>{
  const state=propState(p,i,actions,frame,beat.actors);
  if(state.opacity<=0)return null;
  return <Img key={i} src={staticFile(p.path)} style={{
   position:'absolute',left:state.x*1920,top:state.y*1080,width:p.width*1920,
   height:'auto',opacity:state.opacity,transform:'scale('+state.scale+')',transformOrigin:'center bottom',
   ...(p.insert?{background:'#fff3d9',borderRadius:16,boxShadow:'inset 0 0 0 4px #17212b',objectFit:'contain' as const}:{}),
  }}/>;
 };
 return <AbsoluteFill style={{overflow:'hidden',background:'#20252b'}}>
  <AbsoluteFill style={{transform:'translate('+camera.x+'px,'+camera.y+'px) scale('+camera.scale+')',transformOrigin:'center'}}>
   <Img src={staticFile(beat.background)} style={{width:'100%',height:'100%',objectFit:'fill'}}/>
   {beat.overlays.map((o,i)=><Img key={i} src={staticFile(o.path)} style={{position:'absolute',inset:0,width:'100%',height:'100%',opacity:mapOpacity(o,i,actions,frame)}}/>)}
    {beat.props.map((p,i)=>!p.heldBy&&!p.insert&&drawProp(p,i))}
    {beat.actors.map(a=><React.Fragment key={a.role}>
     <ActorView actor={a} actions={actions} frame={frame}/>
     {beat.props.map((p,i)=>p.heldBy===a.role&&drawProp(p,i))}
    </React.Fragment>)}
    {beat.props.map((p,i)=>p.insert&&drawProp(p,i))}
  </AbsoluteFill>
  {beat.title?<div style={{position:'absolute',top:24,left:70,right:70,textAlign:'center',opacity:headlineOpacity(actions,frame)}}>
    <span style={{display:'inline-block',maxWidth:'100%',boxSizing:'border-box',padding:'9px 24px',background:'#17212bf2',borderRadius:12,color:'#fff2ca',fontFamily:'Arial,sans-serif',fontWeight:900,fontSize:beat.title.length>48?36:beat.title.length>34?46:56,lineHeight:1.12,overflowWrap:'anywhere'}}>{beat.title}</span>
   </div>:null}
  {actions.filter(a=>['data-bars','timeline-steps'].includes(a.kind)&&frame>=a.at).map((a,i)=><InformationPanel key={i} action={a} frame={frame}/>)}
  {actions.filter(a=>a.kind==='card'&&frame>=a.at).map((a,i)=><div key={i} style={{position:'absolute',left:(a.x??.55)*1920,top:(a.y??.28)*1080,width:500,padding:'24px 30px',boxSizing:'border-box',background:'#fff0d4',color:'#21252b',border:'4px solid #15191f',borderRadius:9,font:'800 38px Arial,sans-serif',lineHeight:1.18,opacity:progress(frame,a)}}>{a.text}<div style={{font:'600 19px Arial,sans-serif',marginTop:12,color:'#4b5056'}}>SOURCE {a.sourceId}</div></div>)}
 </AbsoluteFill>;
};
const SceneView:React.FC<{scene:Scene}>=({scene})=><AbsoluteFill>{scene.beats.map(b=><Sequence key={b.id} from={b.from} durationInFrames={b.duration} name={b.id}><BeatView beat={b}/></Sequence>)}{scene.audio.map(a=><Sequence key={a.id} from={a.from} durationInFrames={a.duration}><Audio src={staticFile(a.path)}/></Sequence>)}</AbsoluteFill>;
const Full:React.FC<{timeline:Timeline}>=({timeline})=><AbsoluteFill>{timeline.scenes.map(s=><Sequence key={s.id} from={s.from} durationInFrames={s.duration} name={s.id}><SceneView scene={s}/></Sequence>)}</AbsoluteFill>;
const Root:React.FC=()=>{const {timeline}=getInputProps<{timeline?:Timeline}>();if(!timeline||timeline.motionVersion!==3||!timeline.scenes?.length)return <Composition id="STUDIO-V3-NEEDS-PROPS" component={()=> <AbsoluteFill style={{background:'#161b23',color:'white',fontSize:42,alignItems:'center',justifyContent:'center'}}>V3 motion plan required</AbsoluteFill>} durationInFrames={1} fps={30} width={1920} height={1080}/>;
 return <><Composition id="STUDIO-FULL" component={Full} defaultProps={{timeline}} durationInFrames={timeline.duration} fps={30} width={1920} height={1080}/>{timeline.scenes.map(s=><Composition key={s.id} id={'STUDIO-'+s.id} component={SceneView} defaultProps={{scene:s}} durationInFrames={s.duration} fps={30} width={1920} height={1080}/>)}</>};
registerRoot(Root);
