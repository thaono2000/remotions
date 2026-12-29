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
import {actorBox, panelSize, pictureState} from './motion.mjs';
import type {PanelState} from './motion.mjs';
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
	// Where the mouth is in this picture, see studio/v3-talk.mjs.
	mouth?: {
		cover: number[];
		skin: string;
		x: number;
		y: number;
		w: number;
		own: number;
		round?: boolean;
	};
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
type Rect = {x: number; y: number; width: number; height: number};
// The compiler decides where rows break, so the letters fit without measuring.
type Writing = {
	headingRows?: string[];
	lines?: {rows: string[]; mark?: 'check' | 'cross' | 'open'}[];
	bigRows?: string[];
	tone: string;
	size: number;
	height: number;
};
// How much of each part of a text is seen while the words change.
type Words = {
	shift: number;
	heading: number;
	big: number;
	lines: number[];
	marks: number[];
};
// One drawing of an object on a stage. Everything is measured in pixels from
// the middle of the lower edge of what is seen.
type Look = {
	path: string;
	image: Rect;
	seen: {width: number; height: number};
	ghost?: boolean;
	area?: Rect;
	text?: Writing;
};
type Tag = {
	rows: string[];
	tone: string;
	size: number;
	x: number;
	y: number;
	opacity: number;
	scale: number;
};
type StagePropState = {
	x: number;
	y: number;
	angle: number;
	depth: number;
	opacity: number;
	looks: {look: Look; opacity: number; words: Words}[];
	tag: Tag | null;
	seen: {width: number; height: number};
	holder: string | null;
	resting: boolean;
	hanging: boolean;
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
// A mouth drawn over the flat white face: closed, half open or open.
const MouthView: React.FC<{
	art: Art;
	level?: number;
	flip?: boolean;
}> = ({art, level: mouth, flip}) => {
	const m = art.mouth;
	if (!m || mouth === undefined || mouth === m.own) return null;
	const [x0, y0, x1, y1] = m.cover,
		w = m.w * (mouth === 2 ? 1 : 0.8) * (m.round ? 0.55 : 1),
		h = m.w * (mouth === 2 ? 0.6 : 0.3) * (m.round ? 1.15 : 1),
		l = m.x - w / 2,
		r = m.x + w / 2,
		id = `mouth-${Math.round(m.x)}-${Math.round(m.y)}-${mouth}`,
		shape = m.round
			? `M ${m.x} ${m.y} C ${r} ${m.y} ${r} ${m.y + h} ${m.x} ${m.y + h} C ${l} ${m.y + h} ${l} ${m.y} ${m.x} ${m.y} Z`
			: `M ${l} ${m.y} Q ${m.x} ${m.y + h * 0.16} ${r} ${m.y} C ${r - w * 0.02} ${m.y + h * 0.75} ${m.x + w * 0.22} ${m.y + h} ${m.x} ${m.y + h} C ${m.x - w * 0.28} ${m.y + h} ${l + w * 0.02} ${m.y + h * 0.7} ${l} ${m.y} Z`;
	return (
		<svg
			viewBox={`0 0 ${art.width} ${art.height}`}
			style={{
				position: 'absolute',
				left: 0,
				top: 0,
				width: '100%',
				height: '100%',
				transform: flip ? 'scaleX(-1)' : undefined,
			}}
		>
			<defs>
				<clipPath id={id}>
					<path d={shape} />
				</clipPath>
				<filter id={id + 's'}>
					<feGaussianBlur stdDeviation="3" />
				</filter>
			</defs>
			{m.cover.length > 4 ? (
				<polygon
					points={m.cover.join(' ')}
					fill={m.skin}
					stroke={m.skin}
					strokeWidth={6}
					strokeLinejoin="round"
					filter={`url(#${id}s)`}
				/>
			) : (
				<rect
					x={x0}
					y={y0}
					width={x1 - x0}
					height={y1 - y0}
					rx={Math.min(x1 - x0, y1 - y0) * 0.45}
					fill={m.skin}
					filter={`url(#${id}s)`}
				/>
			)}
			{mouth === 0 ? (
				<path
					d={`M ${m.x - m.w * 0.42} ${m.y + 14} Q ${m.x} ${m.y + 42} ${m.x + m.w * 0.42} ${m.y + 12}`}
					fill="none"
					stroke="#0b0b0d"
					strokeWidth={8}
					strokeLinecap="round"
				/>
			) : (
				<>
					<path d={shape} fill="#3f1a1d" />
					<ellipse
						cx={m.x - w * 0.06}
						cy={m.y + h * 1.02}
						rx={w * 0.34}
						ry={h * 0.48}
						fill="#e98a80"
						clipPath={`url(#${id})`}
					/>
					<path
						d={shape}
						fill="none"
						stroke="#0b0b0d"
						strokeWidth={8}
						strokeLinejoin="round"
					/>
				</>
			)}
		</svg>
	);
};
const ActorView: React.FC<{
	state: Actor & {opacity: number; leanDegrees: number; mouth?: number};
}> = ({state: s}) => {
	const b = actorBox(s);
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
				<MouthView art={s.art} level={s.mouth} flip={s.flip} />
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
const tones: Record<string, string> = {
	dark: '#1d2a35',
	red: '#b3261e',
	green: '#1f7a3d',
	amber: '#9a5b00',
};
const Rows: React.FC<{rows: string[]}> = ({rows}) =>
	rows.map((row, i) => <div key={i}>{row}</div>);
// Real text on the empty part of a drawn paper, screen or label.
const WritingView: React.FC<{text: Writing; area: Rect; words: Words}> = ({
	text: t,
	area,
	words,
}) => (
	<div
		style={{
			position: 'absolute',
			left: area.x,
			top: area.y + words.shift,
			width: area.width,
			height: area.height,
			display: 'flex',
			flexDirection: 'column',
			justifyContent: t.bigRows ? 'center' : 'flex-start',
			fontFamily: 'Arial,sans-serif',
			fontSize: t.size,
			fontWeight: 700,
			lineHeight: 1.14,
			color: tones.dark,
			whiteSpace: 'nowrap',
		}}
	>
		{t.headingRows ? (
			<div
				style={{
					opacity: words.heading,
					textAlign: t.bigRows ? 'center' : 'left',
					borderBottom: t.bigRows ? undefined : `3px solid ${tones.dark}`,
					marginBottom: t.size * 0.34,
				}}
			>
				<Rows rows={t.headingRows} />
			</div>
		) : null}
		{t.bigRows ? (
			<div
				style={{
					opacity: words.big,
					fontSize: t.size * 1.7,
					lineHeight: 1.05,
					textAlign: 'center',
					color: tones[t.tone],
				}}
			>
				<Rows rows={t.bigRows} />
			</div>
		) : null}
		{(t.lines ?? []).map((line, i) => (
			<div
				key={i}
				style={{
					display: 'flex',
					alignItems: 'flex-start',
					// Lines under a big word stand in the middle, a little larger.
					justifyContent: t.bigRows ? 'center' : undefined,
					textAlign: t.bigRows ? 'center' : 'left',
					fontSize: t.bigRows ? '1.2em' : undefined,
					gap: '0.35em',
					marginBottom: '0.24em',
				}}
			>
				{line.mark ? (
					<svg
						viewBox="0 0 20 20"
						style={{
							flexShrink: 0,
							width: '0.95em',
							height: '0.95em',
							marginTop: '0.08em',
						}}
						fill="none"
						strokeLinecap="round"
						strokeLinejoin="round"
					>
						<rect
							x={2}
							y={2}
							width={16}
							height={16}
							rx={2}
							stroke={tones.dark}
							strokeWidth={2}
							opacity={words.lines[i]}
						/>
						{line.mark === 'check' ? (
							<path
								d="M4 10 L9 15 L18 1"
								stroke={tones.green}
								strokeWidth={4}
								opacity={words.marks[i]}
							/>
						) : null}
						{line.mark === 'cross' ? (
							<path
								d="M4 4 L16 16 M16 4 L4 16"
								stroke={tones.red}
								strokeWidth={4}
								opacity={words.marks[i]}
							/>
						) : null}
					</svg>
				) : null}
				<div style={{opacity: words.lines[i]}}>
					<Rows rows={line.rows} />
				</div>
			</div>
		))}
	</div>
);
const LookView: React.FC<{look: Look; opacity: number}> = ({
	look: l,
	opacity,
}) => (
	<div style={{position: 'absolute', opacity}}>
		<Img
			src={staticFile(l.path)}
			style={{
				position: 'absolute',
				left: l.image.x,
				top: l.image.y,
				width: l.image.width,
				height: l.image.height,
				maxWidth: 'none',
				opacity: l.ghost ? 0.4 : 1,
			}}
		/>
		{l.ghost ? (
			// Planned, wished for or missing: an outline instead of the thing.
			<svg
				width={l.seen.width + 24}
				height={l.seen.height + 24}
				style={{
					position: 'absolute',
					left: -l.seen.width / 2 - 12,
					top: -l.seen.height - 12,
				}}
			>
				<rect
					x={4}
					y={4}
					width={l.seen.width + 16}
					height={l.seen.height + 16}
					rx={16}
					fill="none"
					stroke="#fff2ca"
					strokeWidth={6}
					strokeDasharray="22 14"
				/>
			</svg>
		) : null}
	</div>
);
const StagePropView: React.FC<{state: StagePropState}> = ({state: s}) => (
	<div
		style={{
			position: 'absolute',
			left: s.x,
			top: s.y,
			width: 0,
			height: 0,
			opacity: s.opacity,
			transform: s.angle ? `rotate(${s.angle}deg)` : undefined,
			transformOrigin: '0 0',
		}}
	>
		{s.resting ? (
			<div
				style={{
					position: 'absolute',
					left: -s.seen.width * 0.47,
					top: -7,
					width: s.seen.width * 0.94,
					height: 14,
					background: 'rgba(12,14,18,.34)',
					filter: 'blur(5px)',
					borderRadius: '50%',
				}}
			/>
		) : null}
		<div
			style={
				s.hanging
					? {filter: 'drop-shadow(5px 7px 5px rgba(0,0,0,.38))'}
					: undefined
			}
		>
			{s.looks.map(({look, opacity}, i) => (
				<LookView key={i} look={look} opacity={opacity} />
			))}
			{s.looks.map(({look, words}, i) =>
				look.text && look.area ? (
					<WritingView
						key={i}
						text={look.text}
						area={look.area}
						words={words}
					/>
				) : null,
			)}
		</div>
		{s.tag ? (
			<div
				style={{
					position: 'absolute',
					left: s.tag.x,
					top: s.tag.y,
					transform: `translate(-50%,-50%) rotate(-7deg) scale(${s.tag.scale})`,
					opacity: s.tag.opacity,
					padding: `${s.tag.size * 0.12}px ${s.tag.size * 0.34}px`,
					border: `${Math.max(3, s.tag.size * 0.1)}px solid ${tones[s.tag.tone]}`,
					borderRadius: s.tag.size * 0.2,
					background: '#fffaf0',
					color: tones[s.tag.tone],
					fontFamily: 'Arial,sans-serif',
					fontWeight: 900,
					fontSize: s.tag.size,
					lineHeight: 1.05,
					letterSpacing: 1,
					textAlign: 'center',
					whiteSpace: 'nowrap',
				}}
			>
				<Rows rows={s.tag.rows} />
			</div>
		) : null}
	</div>
);
const FlowPanel: React.FC<{state: PanelState}> = ({state}) => {
	const a: Action = state.action,
		items = a.items ?? [],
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
				opacity: state.opacity,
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
				const {amount, active} = state.items[i];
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
const InformationPanel: React.FC<{state: PanelState}> = ({state}) => {
	const a: Action = state.action,
		items = a.items ?? [],
		compact = items.length === 3,
		max = Math.max(1e-12, ...items.map((i) => i.value ?? 0));
	if (a.kind === 'flow-map') return <FlowPanel state={state} />;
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
				opacity: state.opacity,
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
				const {amount, active, text} = state.items[i];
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
									{text}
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
// Laid over the scene, under the title: the middle keeps its colours.
const lights: Record<string, string> = {
	warm: 'radial-gradient(circle at 50% 42%,#fffaf0 0%,#fff1d6 45%,#ffd894 100%)',
	cold: 'radial-gradient(circle at 50% 42%,#f6f9ff 0%,#eef4fd 45%,#9db9de 100%)',
	dark: 'radial-gradient(circle at 50% 45%,#ffffff 0%,#b9c0d6 38%,#3f4663 100%)',
	alarm:
		'radial-gradient(circle at 50% 45%,#ffffff 0%,#fff1ee 48%,#ff9c8b 100%)',
};
// Where the viewer is in the story: one dot for each chapter.
const MarkerView: React.FC<{marker: {index: number; count: number}}> = ({
	marker,
}) => (
	<div
		style={{
			position: 'absolute',
			left: 36,
			top: 36,
			display: 'flex',
			alignItems: 'center',
			gap: 9,
			padding: '11px 14px',
			background: '#17212bd9',
			borderRadius: 18,
		}}
	>
		{Array.from({length: marker.count}, (_, i) => (
			<div
				key={i}
				style={{
					width: i + 1 === marker.index ? 38 : 13,
					height: 13,
					borderRadius: 7,
					background: i < marker.index ? '#ffae55' : '#fff2ca4d',
				}}
			/>
		))}
	</div>
);
const BeatView: React.FC<{beat: Beat}> = ({beat}) => {
	// The only place that reads the frame. See pictureState.
	const picture = pictureState(beat, useCurrentFrame()),
		{camera} = picture;
	const drawProp = (p: Prop, i: number) => {
		const state = picture.props[i];
		if (!state || state.looks) return null;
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
	const drawActor = (a: Actor, n: number) => (
		<React.Fragment key={a.role}>
			{picture.actors[n] ? <ActorView state={picture.actors[n]} /> : null}
			{beat.props.map((p, i) => p.heldBy === a.role && drawProp(p, i))}
			{picture.props.map((p, i) =>
				p?.looks && p.holder === a.role ? (
					<StagePropView key={i} state={p} />
				) : null,
			)}
		</React.Fragment>
	);
	// On a stage, what stands further down the picture stands in front.
	const cast = beat.actors.map((a, n) => ({
		depth: picture.actors[n]?.ground ?? a.ground,
		view: drawActor(a, n),
	}));
	const things = picture.props.flatMap((p, i) =>
		p?.looks && !p.holder
			? [{depth: p.depth, view: <StagePropView key={'prop' + i} state={p} />}]
			: [],
	);
	const stage = beat.motion.template === 'stage';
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
						')' +
						(camera.tilt ? ' rotate(' + camera.tilt + 'deg)' : ''),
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
							opacity: picture.overlays[i],
						}}
					/>
				))}
				{stage
					? null
					: beat.props.map((p, i) => !p.heldBy && !p.insert && drawProp(p, i))}
				{(stage
					? [...things, ...cast].sort((x, y) => x.depth - y.depth)
					: cast
				).map((x) => x.view)}
				{beat.props.map((p, i) => p.insert && drawProp(p, i))}
			</AbsoluteFill>
			{picture.light?.map(({mood, opacity}) => (
				<AbsoluteFill
					key={mood}
					style={{
						background: lights[mood],
						opacity,
						mixBlendMode: 'multiply',
					}}
				/>
			))}
			{picture.marker ? <MarkerView marker={picture.marker} /> : null}
			{picture.title.text ? (
				<div
					style={{
						position: 'absolute',
						top: 24,
						left: 70,
						right: 70,
						textAlign: 'center',
						opacity: picture.title.opacity,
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
								picture.title.text.length > 48
									? 36
									: picture.title.text.length > 34
										? 46
										: 56,
							lineHeight: 1.12,
							overflowWrap: 'anywhere',
						}}
					>
						{picture.title.text}
					</span>
				</div>
			) : null}
			{picture.panels.map((state, i) => (
				<InformationPanel key={i} state={state} />
			))}
			{picture.cards.map(({action: a, opacity}, i) => (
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
						opacity,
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
