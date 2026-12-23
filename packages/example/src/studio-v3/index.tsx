import React from 'react';
import {
	AbsoluteFill,
	Audio,
	Composition,
	Img,
	Sequence,
	registerRoot,
	staticFile,
	useCurrentFrame,
	getInputProps,
} from 'remotion';
import {
	actorState,
	actorBox,
	propState,
	mapOpacity,
	headlineOpacity,
	cameraState,
	progress,
	panelSize,
	panelItemState,
	barText,
} from './motion.mjs';
type Art = {
	path: string;
	width: number;
	height: number;
	anchorX: number;
	anchorY: number;
	visibleHeight: number;
	left: number;
	right: number;
	top: number;
	bottom: number;
	contactX?: number;
	contactY?: number;
};
type Actor = {
	role: string;
	x: number;
	ground: number;
	height: number;
	flip: boolean;
	label: string;
	art: Art;
};
type Action = {
	kind: string;
	at: number;
	frames: number;
	role?: string;
	prop?: number;
	overlay?: number;
	text?: string;
	x?: number;
	y?: number;
	fromX?: number;
	fromY?: number;
	toX?: number;
	toY?: number;
	art?: Art;
	sourceId?: string;
	heading?: string;
	unit?: string;
	items?: {
		label: string;
		at?: number;
		countUp?: boolean;
		value?: number;
		display?: string;
		detail?: string;
	}[];
};
type Prop = {
	path: string;
	x: number;
	y: number;
	width: number;
	atFrame: number;
	heldBy?: string;
	insert?: boolean;
};
type Beat = {
	id: string;
	from: number;
	duration: number;
	background: string;
	title: string;
	camera: {scale: number; x: number; y: number};
	actors: Actor[];
	props: Prop[];
	overlays: {path: string; opacity: number}[];
	motion: {template: string; actions: Action[]};
};
type Scene = {
	id: string;
	from: number;
	duration: number;
	beats: Beat[];
	audio: {id: string; from: number; duration: number; path: string}[];
};
type Timeline = {
	motionVersion: number;
	duration: number;
	fps: number;
	scenes: Scene[];
};
const ActorView: React.FC<{actor: Actor; actions: Action[]; frame: number}> = ({
	actor,
	actions,
	frame,
}) => {
	const s = actorState(actor, actions, frame),
		b = actorBox(s);
	if (s.opacity <= 0) return null;
	return (
		<>
			<div
				style={{
					position: 'absolute',
					left: s.x * 1920 - 42,
					top: s.ground * 1080 - 5,
					width: 84,
					height: 12,
					background: 'rgba(12,14,18,.32)',
					filter: 'blur(4px)',
					borderRadius: '50%',
					opacity: s.opacity,
				}}
			/>
			<div
				style={{
					position: 'absolute',
					left: b.left,
					top: b.top,
					width: b.width,
					height: b.height,
					opacity: s.opacity,
					transform: `rotate(${s.leanDegrees}deg)`,
					transformOrigin: `${(100 * s.art.anchorX) / s.art.width}% ${(100 * s.art.anchorY) / s.art.height}%`,
				}}
			>
				<Img
					src={staticFile(s.art.path)}
					style={{
						width: '100%',
						height: '100%',
						transform: s.flip ? 'scaleX(-1)' : undefined,
					}}
				/>
			</div>
			{s.label && s.opacity > 0.95 ? (
				<div
					style={{
						position: 'absolute',
						left: s.x * 1920,
						top: Math.max(128, b.visibleTop - 38),
						transform: 'translateX(-50%)',
						fontFamily: 'Arial,sans-serif',
						fontSize: 25,
						fontWeight: 800,
						color: '#fff5dc',
						textShadow: '0 2px 5px #111',
						whiteSpace: 'nowrap',
					}}
				>
					{s.label}
				</div>
			) : null}
		</>
	);
};
const FlowPanel: React.FC<{action: Action; frame: number}> = ({
	action: a,
	frame,
}) => {
	const items = a.items ?? [],
		{width, height} = panelSize(a.kind);
	const accent = '#ffae55',
		ink = '#142634',
		paper = '#fff1d5';
	const position = {left: (a.x ?? 0.45) * 1920, top: (a.y ?? 0.21) * 1080};
	return (
		<div
			style={{
				position: 'absolute',
				...position,
				width,
				height,
				overflow: 'hidden',
				borderRadius: 28,
				fontFamily: 'Arial,sans-serif',
				backgroundColor: ink,
				color: paper,
				opacity: progress(frame, a),
				backgroundImage:
					'linear-gradient(#ffffff0a 1px,transparent 1px),linear-gradient(90deg,#ffffff0a 1px,transparent 1px)',
				backgroundSize: '40px 40px',
				boxShadow: 'inset 0 0 0 4px #0c1822',
			}}
		>
			<div
				style={{
					position: 'absolute',
					left: 36,
					top: 210,
					width: 296,
					height: 180,
					borderRadius: 24,
					display: 'grid',
					placeItems: 'center',
					background: accent,
					color: ink,
					padding: '0 18px',
					boxSizing: 'border-box',
					textAlign: 'center',
					overflowWrap: 'anywhere',
					fontWeight: 900,
					fontSize: (a.heading?.length ?? 0) > 17 ? 30 : 36,
					lineHeight: 1.1,
				}}
			>
				{a.heading}
			</div>
			{items.map((item, i) => {
				const {amount, active} = panelItemState(a, i, frame);
				if (amount <= 0) return null;
				const y = 32 + ((height - 64) * (i + 0.5)) / items.length;
				const line = Math.min(1, amount / 0.8),
					node = Math.max(0, (amount - 0.38) / 0.62);
				const color = active ? accent : '#93b7c2';
				return (
					<React.Fragment key={i}>
						<svg
							width={width}
							height={height}
							style={{position: 'absolute', inset: 0}}
						>
							<path
								d={`M332 300 C412 300 402 ${y} 480 ${y}`}
								pathLength={1}
								stroke={color}
								strokeWidth={active ? 7 : 4}
								strokeDasharray="1 1"
								strokeDashoffset={1 - line}
								strokeLinecap="round"
								fill="none"
							/>
							<circle cx={480} cy={y} r={node * 9} fill={color} />
						</svg>
						<div
							style={{
								position: 'absolute',
								left: 492,
								top: y - 60,
								width: 438,
								height: 120,
								boxSizing: 'border-box',
								background: active ? paper : '#213948',
								color: active ? ink : paper,
								border: '3px solid ' + color,
								borderRadius: 18,
								opacity: node,
								transform: 'translateX(' + (1 - node) * 16 + 'px)',
								display: 'flex',
								flexDirection: 'column',
								justifyContent: 'center',
								padding: '0 18px',
								lineHeight: 1.08,
								overflowWrap: 'anywhere',
							}}
						>
							<strong style={{fontSize: item.label.length > 18 ? 25 : 30}}>
								{item.label}
							</strong>
							<div
								style={{
									fontSize: (item.detail?.length ?? 0) > 28 ? 21 : 24,
									marginTop: 5,
								}}
							>
								{item.detail}
							</div>
						</div>
					</React.Fragment>
				);
			})}
		</div>
	);
};
const InformationPanel: React.FC<{action: Action; frame: number}> = ({
	action: a,
	frame,
}) => {
	const items = a.items ?? [],
		p = progress(frame, a),
		compact = items.length === 3,
		max = Math.max(1e-12, ...items.map((i) => i.value ?? 0));
	if (a.kind === 'flow-map') return <FlowPanel action={a} frame={frame} />;
	const bars = a.kind === 'data-bars';
	return (
		<div
			style={{
				position: 'absolute',
				left: (a.x ?? 0.53) * 1920,
				top: (a.y ?? 0.24) * 1080,
				...panelSize(a.kind),
				boxSizing: 'border-box',
				padding: '22px 28px',
				background: '#f5e6c8',
				border: '4px solid #171c23',
				borderRadius: 10,
				color: '#222830',
				fontFamily: 'Arial,sans-serif',
				opacity: p,
			}}
		>
			<div
				style={{
					fontSize: (a.heading?.length ?? 0) > 30 ? 25 : 34,
					fontWeight: 900,
					marginBottom: compact ? 4 : 10,
					lineHeight: 1.1,
				}}
			>
				{a.heading}
			</div>
			{bars ? (
				<div
					style={{
						fontSize: compact ? 20 : 24,
						fontWeight: 600,
						color: '#515b60',
					}}
				>
					{a.unit}
				</div>
			) : null}
			{items.map((item, i) => {
				const {amount, active} = panelItemState(a, i, frame);
				const emphasis = {
					backgroundColor: active ? '#ffcf8c' : 'transparent',
					borderRadius: 6,
				};
				if (bars)
					return (
						<div
							key={i}
							style={{
								marginTop: compact ? 6 : 12,
								opacity: item.at === undefined ? 1 : amount,
								...emphasis,
							}}
						>
							<div
								style={{
									display: 'flex',
									justifyContent: 'space-between',
									alignItems: 'baseline',
									gap: 12,
									fontSize:
										item.label.length + (item.display?.length ?? 0) > 30
											? 22
											: 28,
									fontWeight: 750,
								}}
							>
								<span>{item.label}</span>
								<span
									style={{
										fontSize:
											(item.display?.length ?? 0) > 10 ? 24 : compact ? 28 : 34,
										fontWeight: 900,
										whiteSpace: 'nowrap',
										fontVariantNumeric: 'tabular-nums',
									}}
								>
									{barText(item, amount)}
								</span>
							</div>
							<div
								style={{
									height: compact ? 18 : 26,
									background: '#d6c7a7',
									border: '2px solid #292d30',
								}}
							>
								<div
									style={{
										height: '100%',
										width: ((100 * (item.value ?? 0)) / max) * amount + '%',
										background: ['#426c82', '#b77942', '#6b8062'][i],
									}}
								/>
							</div>
						</div>
					);
				return (
					<div
						key={i}
						style={{
							display: 'flex',
							gap: 15,
							alignItems: 'flex-start',
							marginTop: 12,
							opacity: amount,
							transform: 'translateX(' + -16 * (1 - amount) + 'px)',
							...emphasis,
						}}
					>
						<div
							style={{
								width: 14,
								height: 14,
								marginTop: 9,
								background: '#456c80',
								border: '2px solid #222',
								borderRadius: '50%',
								flexShrink: 0,
							}}
						/>
						<div style={{fontSize: 25, lineHeight: 1.15}}>
							<strong>{item.label}</strong>
							<div style={{fontSize: 22}}>{item.detail}</div>
						</div>
					</div>
				);
			})}
		</div>
	);
};
const BeatView: React.FC<{beat: Beat}> = ({beat}) => {
	const frame = useCurrentFrame(),
		actions = beat.motion.actions,
		camera = cameraState(beat.camera, actions, frame);
	const drawProp = (p: Prop, i: number) => {
		const state = propState(p, i, actions, frame, beat.actors);
		if (state.opacity <= 0) return null;
		return (
			<Img
				key={i}
				src={staticFile(p.path)}
				style={{
					position: 'absolute',
					left: state.x * 1920,
					top: state.y * 1080,
					width: p.width * 1920,
					height: 'auto',
					opacity: state.opacity,
					transform: 'scale(' + state.scale + ')',
					transformOrigin: 'center bottom',
					...(p.insert
						? {
								background: '#fff3d9',
								borderRadius: 16,
								boxShadow: 'inset 0 0 0 4px #17212b',
								objectFit: 'contain' as const,
							}
						: {}),
				}}
			/>
		);
	};
	return (
		<AbsoluteFill style={{overflow: 'hidden', background: '#20252b'}}>
			<AbsoluteFill
				style={{
					transform:
						'translate(' +
						camera.x +
						'px,' +
						camera.y +
						'px) scale(' +
						camera.scale +
						')',
					transformOrigin: 'center',
				}}
			>
				<Img
					src={staticFile(beat.background)}
					style={{width: '100%', height: '100%', objectFit: 'fill'}}
				/>
				{beat.overlays.map((o, i) => (
					<Img
						key={i}
						src={staticFile(o.path)}
						style={{
							position: 'absolute',
							inset: 0,
							width: '100%',
							height: '100%',
							opacity: mapOpacity(o, i, actions, frame),
						}}
					/>
				))}
				{beat.props.map((p, i) => !p.heldBy && !p.insert && drawProp(p, i))}
				{beat.actors.map((a) => (
					<React.Fragment key={a.role}>
						<ActorView actor={a} actions={actions} frame={frame} />
						{beat.props.map((p, i) => p.heldBy === a.role && drawProp(p, i))}
					</React.Fragment>
				))}
				{beat.props.map((p, i) => p.insert && drawProp(p, i))}
			</AbsoluteFill>
			{beat.title ? (
				<div
					style={{
						position: 'absolute',
						top: 24,
						left: 70,
						right: 70,
						textAlign: 'center',
						opacity: headlineOpacity(actions, frame),
					}}
				>
					<span
						style={{
							display: 'inline-block',
							maxWidth: '100%',
							boxSizing: 'border-box',
							padding: '9px 24px',
							background: '#17212bf2',
							borderRadius: 12,
							color: '#fff2ca',
							fontFamily: 'Arial,sans-serif',
							fontWeight: 900,
							fontSize:
								beat.title.length > 48 ? 36 : beat.title.length > 34 ? 46 : 56,
							lineHeight: 1.12,
							overflowWrap: 'anywhere',
						}}
					>
						{beat.title}
					</span>
				</div>
			) : null}
			{actions
				.filter(
					(a) =>
						['data-bars', 'timeline-steps', 'flow-map'].includes(a.kind) &&
						frame >= a.at,
				)
				.map((a, i) => (
					<InformationPanel key={i} action={a} frame={frame} />
				))}
			{actions
				.filter((a) => a.kind === 'card' && frame >= a.at)
				.map((a, i) => (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: (a.x ?? 0.55) * 1920,
							top: (a.y ?? 0.28) * 1080,
							width: 500,
							padding: '24px 30px',
							boxSizing: 'border-box',
							background: '#fff0d4',
							color: '#21252b',
							border: '4px solid #15191f',
							borderRadius: 9,
							font: '800 38px Arial,sans-serif',
							lineHeight: 1.18,
							opacity: progress(frame, a),
						}}
					>
						{a.text}
					</div>
				))}
		</AbsoluteFill>
	);
};
const SceneView: React.FC<{scene: Scene}> = ({scene}) => (
	<AbsoluteFill>
		{scene.beats.map((b) => (
			<Sequence
				key={b.id}
				from={b.from}
				durationInFrames={b.duration}
				name={b.id}
			>
				<BeatView beat={b} />
			</Sequence>
		))}
		{scene.audio.map((a) => (
			<Sequence key={a.id} from={a.from} durationInFrames={a.duration}>
				<Audio src={staticFile(a.path)} />
			</Sequence>
		))}
	</AbsoluteFill>
);
const Full: React.FC<{timeline: Timeline}> = ({timeline}) => (
	<AbsoluteFill>
		{timeline.scenes.map((s) => (
			<Sequence
				key={s.id}
				from={s.from}
				durationInFrames={s.duration}
				name={s.id}
			>
				<SceneView scene={s} />
			</Sequence>
		))}
	</AbsoluteFill>
);
const Root: React.FC = () => {
	const {timeline} = getInputProps<{timeline?: Timeline}>();
	if (!timeline || timeline.motionVersion !== 3 || !timeline.scenes?.length)
		return (
			<Composition
				id="STUDIO-V3-NEEDS-PROPS"
				component={() => (
					<AbsoluteFill
						style={{
							background: '#161b23',
							color: 'white',
							fontSize: 42,
							alignItems: 'center',
							justifyContent: 'center',
						}}
					>
						V3 motion plan required
					</AbsoluteFill>
				)}
				durationInFrames={1}
				fps={30}
				width={1920}
				height={1080}
			/>
		);
	return (
		<>
			<Composition
				id="STUDIO-FULL"
				component={Full}
				defaultProps={{timeline}}
				durationInFrames={timeline.duration}
				fps={30}
				width={1920}
				height={1080}
			/>
			{timeline.scenes.map((s) => (
				<Composition
					key={s.id}
					id={'STUDIO-' + s.id}
					component={SceneView}
					defaultProps={{scene: s}}
					durationInFrames={s.duration}
					fps={30}
					width={1920}
					height={1080}
				/>
			))}
		</>
	);
};
registerRoot(Root);
