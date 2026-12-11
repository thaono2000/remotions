import React from 'react';
import {AbsoluteFill, Audio, Composition, Img, Sequence, interpolate, registerRoot, staticFile, useCurrentFrame} from 'remotion';

type Actor = {
	role: string; path: string; width: number; heightPx: number;
	x: number; ground: number; height: number; enterFrames: number; flip: boolean; label: string;
	pose: {path: string; width: number; height: number; atFrame: number} | null;
};
type Beat = {
	id: string; from: number; duration: number; meaning: string; background: string; title: string;
	camera: {scale: number; x: number; y: number}; actors: Actor[];
	overlays: {path: string; opacity: number}[];
	props: {path: string; x: number; y: number; width: number; atFrame: number}[];
};
type Scene = {id: string; from: number; duration: number; beats: Beat[]; audio: {id: string; from: number; duration: number; path: string}[]};
type Timeline = {fps: number; width: number; height: number; duration: number; scenes: Scene[]};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const GroundedActor: React.FC<{actor: Actor}> = ({actor}) => {
	const frame = useCurrentFrame();
	const p = actor.pose && frame >= actor.pose.atFrame ? actor.pose : null;
	const h = actor.height * 1080;
	const w = h * (p ? p.width / p.height : actor.width / actor.heightPx);
	const enter = actor.enterFrames ? interpolate(frame,[0,actor.enterFrames],[0,1],clamp) : 1;
	const shift = (actor.x < .5 ? -60 : 60) * (1-enter);
	return (
		<div style={{position:'absolute',left:actor.x*1920-w/2+shift,top:actor.ground*1080-h,width:w,height:h,opacity:enter}}>
			<div style={{position:'absolute',left:'15%',right:'15%',bottom:-5,height:16,borderRadius:'50%',background:'rgba(10,12,15,.50)',filter:'blur(5px)'}} />
			<Img src={staticFile(p?.path ?? actor.path)} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'contain',transform:actor.flip?'scaleX(-1)':undefined}} />
			{actor.label && enter>=.95 ? <div style={{position:'absolute',top:4,left:'50%',transform:'translate(-50%,0)',color:'#fff2ca',background:'rgba(9,17,26,.92)',border:'1px solid #f7dfad',padding:'6px 14px',fontSize:23,fontWeight:800,letterSpacing:1.5,whiteSpace:'nowrap'}}>{actor.label}</div> : null}
		</div>
	);
};

const BeatView: React.FC<{beat: Beat}> = ({beat}) => {
	const frame=useCurrentFrame();
	return (
		<AbsoluteFill style={{overflow:'hidden',backgroundColor:'#20252b'}}>
			<AbsoluteFill style={{transform:'translate('+beat.camera.x+'px,'+beat.camera.y+'px) scale('+beat.camera.scale+')',transformOrigin:'center'}}>
				<Img src={staticFile(beat.background)} style={{width:'100%',height:'100%',objectFit:'fill'}} />
				{beat.overlays.map((o,i)=><Img key={i} src={staticFile(o.path)} style={{position:'absolute',inset:0,width:'100%',height:'100%',opacity:o.opacity}} />)}
			</AbsoluteFill>
			{beat.props.map((p,i)=>frame<p.atFrame?null:<Img key={i} src={staticFile(p.path)} style={{position:'absolute',left:p.x*1920,top:p.y*1080,width:p.width*1920,height:'auto'}} />)}
			{beat.actors.map(actor=><GroundedActor key={actor.role} actor={actor}/>)}
			{beat.title ? <div style={{position:'absolute',top:40,left:80,right:80,textAlign:'center',fontFamily:'Arial, sans-serif',fontSize:58,fontWeight:900,color:'#fff2ca',textShadow:'0 3px 7px #121820',lineHeight:1.1}}>{beat.title}</div>:null}
		</AbsoluteFill>
	);
};
const SceneView: React.FC<{scene: Scene}> = ({scene}) => (
	<AbsoluteFill>
		{scene.beats.map(b=><Sequence key={b.id} from={b.from} durationInFrames={b.duration} name={b.id}><BeatView beat={b}/></Sequence>)}
		{scene.audio.map(a=><Sequence key={a.id} from={a.from} durationInFrames={a.duration}><Audio src={staticFile(a.path)}/></Sequence>)}
	</AbsoluteFill>
);
const Full: React.FC<{timeline: Timeline}> = ({timeline}) => (
	<AbsoluteFill>{timeline.scenes.map(s=><Sequence key={s.id} from={s.from} durationInFrames={s.duration} name={s.id}><SceneView scene={s}/></Sequence>)}</AbsoluteFill>
);

// Dynamic composition registration from the validated CLI props. No existing WWI entrypoint is edited.
import {getInputProps} from 'remotion';
const Root: React.FC = () => {
	const {timeline}=getInputProps<{timeline?: Timeline}>();
	if(!timeline || !timeline.scenes?.length) return <Composition id="STUDIO-NEEDS-PROPS" component={()=><AbsoluteFill style={{backgroundColor:'#20252b',color:'white',justifyContent:'center',alignItems:'center',fontSize:48}}>Run node studio/smoke.mjs open, or node studio/cli.mjs open EPISODE</AbsoluteFill>} durationInFrames={1} fps={30} width={1920} height={1080}/>;
	return <>
		<Composition id="STUDIO-FULL" component={Full} defaultProps={{timeline}} durationInFrames={timeline.duration} fps={30} width={1920} height={1080}/>
		{timeline.scenes.map(scene=><Composition key={scene.id} id={'STUDIO-'+scene.id} component={SceneView} defaultProps={{scene}} durationInFrames={scene.duration} fps={30} width={1920} height={1080}/>)}
	</>;
};
registerRoot(Root);
