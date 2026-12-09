import React from 'react';
import {
	AbsoluteFill,
	Easing,
	getInputProps,
	Img,
	interpolate,
	spring,
	staticFile,
	useCurrentFrame,
	useVideoConfig,
} from 'remotion';
import {LayeredCharacter} from '../../production/LayeredCharacter';

// SC10 — Austria Declares War, Russia Mobilizes (playbook V4 scene SC12; episode numbering = playbook − 2).
// Blueprint: reports/SC10_composition_blueprint.md (1140 frames, 3 visual worlds).

const clamp = {
	extrapolateLeft: 'clamp',
	extrapolateRight: 'clamp',
} as const;

const asset = (name: string) => staticFile(`assets/${name}`);

const GOLD = '#c9a568';
const INK = '#1b232a';
const PAPER = '#f1e7d0';
const RED = '#b3261e';
const GREEN = '#2f6b3a';

// ======================================================================
// World 1 — the JULY CRISIS chat, rebuilt exactly as SC09 left it.
// Copied from SC09 (not imported). `f9` is SC09's frame number.
// ======================================================================
const SC09_LAST_FRAME = 1109;
const SC08_LAST_FRAME = 1049;
const HEADER_H = 120;
const AVATAR = {x: 40, y: 14, d: 92};
const TILE_TOP = 140;
const TILE_H = 904;
const TILE_A_X = 40;
const TILE_SPLIT_W = 900;
const TILE_B_X = 980;
const ACTOR_H = 760;
const ACTOR_BOTTOM = 40;
const AH_W = (1024 * ACTOR_H) / 1536;
const RS_W = (1086 * ACTOR_H) / 1448;
const RS_CENTER = 560;
const AH_CENTER = TILE_SPLIT_W * 0.42;

const ROOM_END_SCALE = 1.1;
const toLayer = (s: number, c: number) => c + (s - c) / ROOM_END_SCALE;
const ROOM_BUBBLES = [
	{at: 880, x: 1470, y: 150},
	{at: 905, x: 690, y: 205},
	{at: 930, x: 1150, y: 300},
	{at: 990, x: 330, y: 330},
	{at: 1000, x: 1590, y: 240},
	{at: 1010, x: 980, y: 150},
	{at: 1022, x: 520, y: 470},
	{at: 1034, x: 1290, y: 410},
].map((b) => ({at: b.at, x: toLayer(b.x, 960), y: toLayer(b.y, 540)}));

const MEMBERS = [
	{key: 'gb', x: 150, y: 500},
	{key: 'de', x: 370, y: 290},
	{key: 'ru', x: 1060, y: 300},
	{key: 'fr', x: 1430, y: 380},
];

const chatPush = (f9: number) => 1 + (0.015 * (f9 - 150)) / 960;

const TypingDots: React.FC<{readonly t: number; readonly size: number}> = ({t, size}) => (
	<>
		{[0, 1, 2].map((i) => (
			<div
				key={i}
				style={{
					width: size,
					height: size,
					borderRadius: size / 2,
					backgroundColor: INK,
					opacity: 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t / 3 - i * 1.1)),
				}}
			/>
		))}
	</>
);

const RoomBubble: React.FC<{readonly frame: number; readonly at: number; readonly x: number; readonly y: number}> = ({
	frame,
	at,
	x,
	y,
}) => {
	const {fps} = useVideoConfig();
	if (frame < at) {
		return null;
	}

	const pop = spring({frame: frame - at, fps, config: {damping: 11, stiffness: 220}});
	return (
		<div
			style={{
				position: 'absolute',
				left: x,
				top: y,
				width: 104,
				height: 52,
				borderRadius: 26,
				backgroundColor: 'rgba(246, 239, 224, 0.96)',
				border: `3px solid ${INK}`,
				boxShadow: '0 6px 16px rgba(0,0,0,.35)',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				gap: 9,
				scale: pop,
				transformOrigin: 'left bottom',
			}}
		>
			<TypingDots t={frame - at} size={12} />
		</div>
	);
};

const Tag: React.FC<{readonly text: string; readonly opacity: number}> = ({text, opacity}) => (
	<div
		style={{
			position: 'absolute',
			left: '50%',
			bottom: '100%',
			marginBottom: 14,
			transform: `translateX(-50%) translateY(${(1 - opacity) * 10}px)`,
			padding: '7px 16px',
			whiteSpace: 'nowrap',
			backgroundColor: 'rgba(9, 17, 26, 0.92)',
			border: '1px solid rgba(255, 241, 203, 0.62)',
			color: '#fff2ca',
			fontFamily: 'Arial, sans-serif',
			fontSize: 24,
			fontWeight: 800,
			letterSpacing: 3,
			opacity,
		}}
	>
		{text}
	</div>
);

/** Grounded actor slot: canvas-sized box on the floor, contact shadow and tag. */
const Actor: React.FC<{
	readonly centerX: number;
	readonly bottom: number;
	readonly width: number;
	readonly height: number;
	readonly offsetX: number;
	readonly offsetY: number;
	readonly tag: string;
	readonly tagOpacity: number;
	readonly tagTop: number;
	readonly hideText: boolean;
	readonly children: React.ReactNode;
}> = ({centerX, bottom, width, height, offsetX, offsetY, tag, tagOpacity, tagTop, hideText, children}) => (
	<div
		style={{
			position: 'absolute',
			left: centerX - width / 2 + offsetX,
			bottom,
			width,
			height,
		}}
	>
		<div
			style={{
				position: 'absolute',
				left: '26%',
				width: '48%',
				bottom: -12,
				height: 30,
				borderRadius: '50%',
				background: 'radial-gradient(ellipse, rgba(0,0,0,.5) 0%, rgba(0,0,0,.22) 50%, transparent 74%)',
			}}
		/>
		<div style={{position: 'absolute', inset: 0, translate: `0 ${offsetY}px`}}>{children}</div>
		{hideText ? null : (
			<div style={{position: 'absolute', left: 0, right: 0, top: tagTop + offsetY}}>
				<Tag text={tag} opacity={tagOpacity} />
			</div>
		)}
	</div>
);

const Tile: React.FC<{
	readonly x: number;
	readonly width: number;
	readonly bg: string;
	readonly bgWidth: number;
	readonly children: React.ReactNode;
}> = ({x, width, bg, bgWidth, children}) => {
	const bgHeight = (bgWidth * 941) / 1672;
	return (
		<div
			style={{
				position: 'absolute',
				left: x,
				top: TILE_TOP,
				width,
				height: TILE_H,
				overflow: 'hidden',
				borderRadius: 18,
				border: '2px solid rgba(201,165,104,.55)',
				boxSizing: 'border-box',
				backgroundColor: '#0b1218',
			}}
		>
			<Img
				src={asset(bg)}
				style={{
					position: 'absolute',
					left: (width - bgWidth) / 2,
					top: TILE_H - bgHeight,
					width: bgWidth,
					height: bgHeight,
				}}
			/>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					background: 'linear-gradient(180deg, rgba(8,12,16,.42), rgba(8,12,16,.08) 40%, rgba(8,12,16,.1))',
				}}
			/>
			{children}
		</div>
	);
};

const FaceAvatar: React.FC<{readonly src: string; readonly fx: number; readonly fy: number; readonly d: number}> = ({
	src,
	fx,
	fy,
	d,
}) => {
	const k = d / 250;
	return (
		<div
			style={{
				position: 'relative',
				width: d,
				height: d,
				borderRadius: d / 2,
				overflow: 'hidden',
				border: `3px solid ${GOLD}`,
				boxSizing: 'border-box',
				backgroundColor: '#0b1218',
				flexShrink: 0,
			}}
		>
			<Img
				src={asset(src)}
				style={{
					position: 'absolute',
					left: d / 2 - fx * k,
					top: d / 2 - fy * k,
					width: 1672 * k,
					height: 941 * k,
					maxWidth: 'none',
				}}
			/>
		</div>
	);
};

const Badge: React.FC<{readonly text: string; readonly scale: number}> = ({text, scale}) => (
	<div
		style={{
			minWidth: 34,
			height: 34,
			padding: '0 8px',
			borderRadius: 17,
			backgroundColor: RED,
			border: '3px solid #0b1218',
			color: '#fff',
			fontFamily: 'Arial, sans-serif',
			fontSize: 19,
			fontWeight: 800,
			display: 'flex',
			alignItems: 'center',
			justifyContent: 'center',
			boxSizing: 'border-box',
			scale,
		}}
	>
		{text}
	</div>
);

const IconPropaganda: React.FC = () => (
	<svg width={64} height={64} viewBox="0 0 64 64">
		<rect x={10} y={12} width={40} height={42} rx={3} fill={PAPER} stroke={INK} strokeWidth={4} />
		<path d="M17 22h26M17 30h26M17 37h18M17 44h22" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
		<circle cx={42} cy={42} r={16} fill="none" stroke={RED} strokeWidth={5} />
		<path d="M31 31 L53 53" stroke={RED} strokeWidth={5} strokeLinecap="round" />
	</svg>
);

const IconArrest: React.FC = () => (
	<svg width={64} height={64} viewBox="0 0 64 64">
		<circle cx={18} cy={45} r={12} fill="none" stroke={INK} strokeWidth={6} />
		<circle cx={46} cy={19} r={12} fill="none" stroke={INK} strokeWidth={6} />
		<rect x={23} y={30} width={8} height={11} rx={4} fill="#9aa3a8" stroke={INK} strokeWidth={3} transform="rotate(-45 27 35)" />
		<rect x={33} y={22} width={8} height={11} rx={4} fill="#9aa3a8" stroke={INK} strokeWidth={3} transform="rotate(-45 37 27)" />
		<circle cx={18} cy={45} r={5} fill="#9aa3a8" opacity={0.5} />
		<circle cx={46} cy={19} r={5} fill="#9aa3a8" opacity={0.5} />
	</svg>
);

const IconInquiry: React.FC = () => (
	<svg width={64} height={64} viewBox="0 0 64 64">
		<circle cx={27} cy={27} r={16} fill="#dfe8ea" stroke={INK} strokeWidth={5} />
		<path d="M20 22 Q24 17 30 18" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
		<path d="M39 39 L56 56" stroke={INK} strokeWidth={8} strokeLinecap="round" />
	</svg>
);

const SEAL_PATH =
	'M22 2 L27 7 L34 5 L35 12 L41 16 L38 22 L41 28 L35 32 L34 39 L27 37 L22 42 L17 37 L10 39 L9 32 L3 28 L6 22 L3 16 L9 12 L10 5 L17 7 Z';

const Seal: React.FC<{readonly d: number}> = ({d}) => (
	<svg width={d} height={d} viewBox="0 0 44 44">
		<path d={SEAL_PATH} fill={RED} stroke={INK} strokeWidth={2.5} />
		<circle cx={22} cy={22} r={9} fill="none" stroke="#e8b4a8" strokeWidth={2} />
	</svg>
);

const Stamp: React.FC<{readonly ok: boolean; readonly pop: number}> = ({ok, pop}) => {
	const color = ok ? GREEN : RED;
	return (
		<svg
			width={60}
			height={60}
			viewBox="0 0 60 60"
			style={{scale: 1 + 0.6 * (1 - pop), rotate: ok ? '-10deg' : '8deg', opacity: Math.min(1, pop * 3)}}
		>
			<circle cx={30} cy={30} r={25} fill="rgba(255,255,255,.35)" stroke={color} strokeWidth={5} />
			{ok ? (
				<path d="M17 31 L26 40 L44 20" fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
			) : (
				<path d="M19 19 L41 41 M41 19 L19 41" stroke={color} strokeWidth={7} strokeLinecap="round" />
			)}
		</svg>
	);
};

const Telegram: React.FC = () => (
	<svg width={70} height={52} viewBox="0 0 70 52">
		<rect x={3} y={3} width={64} height={46} rx={4} fill={PAPER} stroke={INK} strokeWidth={4} />
		<path d="M5 6 L35 30 L65 6" fill="none" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
		<circle cx={35} cy={30} r={9} fill={RED} stroke={INK} strokeWidth={2.5} />
	</svg>
);

const ChatBubble: React.FC<{
	readonly x: number;
	readonly y: number;
	readonly scale: number;
	readonly origin: string;
	readonly children: React.ReactNode;
}> = ({x, y, scale, origin, children}) =>
	scale <= 0.001 ? null : (
		<div
			style={{
				position: 'absolute',
				left: x,
				top: y,
				padding: '12px 16px',
				borderRadius: 22,
				backgroundColor: 'rgba(246, 239, 224, 0.97)',
				border: `3px solid ${INK}`,
				boxShadow: '0 8px 18px rgba(0,0,0,.4)',
				display: 'flex',
				alignItems: 'center',
				gap: 10,
				scale,
				transformOrigin: origin,
			}}
		>
			{children}
		</div>
	);

const DEMANDS = [
	{icon: <IconPropaganda />, text: 'Stop anti-Austrian propaganda', ok: true},
	{icon: <IconArrest />, text: 'Arrest the plotters', ok: true},
	{icon: <IconInquiry />, text: 'Austrian officials join the inquiry', ok: false},
];

// ---------- New SC10 glyphs (ink-outlined UI / map marks, not props on a painted scene) ----------

/** Two crossed sabres: the universal "war" mark. */
const Sabres: React.FC<{readonly size: number; readonly color: string; readonly hilt: string}> = ({size, color, hilt}) => (
	<svg width={size} height={size} viewBox="0 0 100 100">
		{[1, -1].map((dir) => (
			<g key={dir} transform={dir === 1 ? undefined : 'translate(100 0) scale(-1 1)'}>
				{/* curved blade from lower-left hilt to upper-right tip */}
				<path d="M24 78 Q50 58 84 12 Q62 50 30 84 Z" fill="#e9eef0" stroke={color} strokeWidth={5} strokeLinejoin="round" />
				{/* guard + grip */}
				<path d="M14 70 L36 92" stroke={color} strokeWidth={8} strokeLinecap="round" />
				<path d="M15 71 L35 91" stroke={hilt} strokeWidth={3.5} strokeLinecap="round" />
				<path d="M24 82 L10 96" stroke={color} strokeWidth={9} strokeLinecap="round" />
				<path d="M23 83 L11 95" stroke={hilt} strokeWidth={4} strokeLinecap="round" />
			</g>
		))}
	</svg>
);

/** Red ink stamp: crossed sabres inside a double ring. */
const WarStamp: React.FC<{readonly d: number}> = ({d}) => (
	<svg width={d} height={d} viewBox="0 0 120 120">
		<circle cx={60} cy={60} r={54} fill="rgba(179,38,30,.10)" stroke={RED} strokeWidth={7} />
		<circle cx={60} cy={60} r={44} fill="none" stroke={RED} strokeWidth={3} />
		<g transform="translate(22 22) scale(.76)">
			{[1, -1].map((dir) => (
				<g key={dir} transform={dir === 1 ? undefined : 'translate(100 0) scale(-1 1)'}>
					<path d="M24 78 Q50 58 84 12 Q62 50 30 84 Z" fill={RED} />
					<path d="M14 70 L36 92" stroke={RED} strokeWidth={8} strokeLinecap="round" />
					<path d="M24 82 L10 96" stroke={RED} strokeWidth={9} strokeLinecap="round" />
				</g>
			))}
		</g>
	</svg>
);

/** Wax seal broken in two (the sealed telegram has been opened). */
const BrokenSeal: React.FC<{readonly d: number; readonly open: number}> = ({d, open}) => (
	<svg width={d} height={d} viewBox="-6 -6 56 56" style={{overflow: 'visible'}}>
		<g transform={`translate(${-4 * open} ${2 * open}) rotate(${-10 * open} 22 22)`}>
			<path d={SEAL_PATH} fill={RED} stroke={INK} strokeWidth={2.5} clipPath="url(#sc10-seal-left)" />
		</g>
		<g transform={`translate(${4 * open} ${-2 * open}) rotate(${10 * open} 22 22)`}>
			<path d={SEAL_PATH} fill={RED} stroke={INK} strokeWidth={2.5} clipPath="url(#sc10-seal-right)" />
		</g>
		<defs>
			<clipPath id="sc10-seal-left">
				<path d="M-10 -10 L24 -10 L18 20 L26 26 L20 60 L-10 60 Z" />
			</clipPath>
			<clipPath id="sc10-seal-right">
				<path d="M24 -10 L60 -10 L60 60 L20 60 L26 26 L18 20 Z" />
			</clipPath>
		</defs>
	</svg>
);

const Card: React.FC<{readonly text: string; readonly opacity: number}> = ({text, opacity}) => (
	<div
		style={{
			position: 'absolute',
			left: 120,
			top: 62,
			padding: '18px 26px',
			backgroundColor: 'rgba(13, 21, 28, 0.76)',
			borderLeft: `7px solid ${GOLD}`,
			color: '#f5eddd',
			fontFamily: 'Georgia, serif',
			fontSize: 54,
			fontWeight: 700,
			letterSpacing: 1.2,
			lineHeight: 1.12,
			textShadow: '0 3px 10px rgba(0,0,0,.45)',
			opacity,
			translate: `${(1 - opacity) * -16}px 0`,
		}}
	>
		{text}
	</div>
);

// ---------- Declaration card geometry (chat-layer coordinates) ----------
const DECL = {x: 680, y: 355, w: 560, h: 450};
const THUMB = {x: 702, y: 489, w: 516, h: 290};
const ENVELOPE_START = {x: 157, y: 331};
const ENVELOPE_END = {x: 960, y: 580};

// ======================================================================
// World 2 — key scene scene_p3_02_austria_tags_serbia.png
// Local (1672×941) → layer (1920×1080, cover): k = 1.14833.
// ======================================================================
const KS_K = 1920 / 1672;
const ks = (x: number, y: number) => ({x: x * KS_K, y: y * KS_K - 0.3});
const KS_STAMP = ks(945, 530);
const KS_AH_TAG = ks(714, 200); // just right of the Austrian's helmet brim
const KS_RS_TAG = ks(1230, 236);
const KS_TABLE = ks(640, 800); // table map only: no faces, sash or paper in view at Z 3.4

const keyCamera = (frame: number) => {
	if (frame < 420) {
		const t = interpolate(frame, [215, 420], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
		return {z: 1 + 0.08 * t, fx: 960 + 40 * t, fy: 540 + 20 * t};
	}

	const t = interpolate(frame, [420, 475], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	return {z: 1.08 + (3.4 - 1.08) * t, fx: 1000 + (KS_TABLE.x - 1000) * t, fy: 560 + (KS_TABLE.y - 560) * t};
};

/** The key scene as a 1920×1080 camera layer (used in the thumbnail, the expander and full frame). */
const KeyScene: React.FC<{readonly frame: number; readonly hideText: boolean}> = ({frame, hideText}) => {
	const {fps} = useVideoConfig();
	const cam = keyCamera(frame);
	const stampPop = frame >= 300 ? spring({frame: frame - 300, fps, config: {damping: 11, stiffness: 240}}) : 0;
	const jolt = frame >= 300 && frame < 316 ? 7 * Math.sin((frame - 300) * 2.1) * (1 - (frame - 300) / 16) : 0;
	const tagsOut = interpolate(frame, [410, 425], [1, 0], clamp);
	const ahTag = interpolate(frame, [235, 245], [0, 1], clamp) * tagsOut;
	const rsTag = interpolate(frame, [262, 272], [0, 1], clamp) * tagsOut;

	return (
		<div
			style={{
				position: 'absolute',
				left: 0,
				top: 0,
				width: 1920,
				height: 1080,
				transformOrigin: '0 0',
				transform: `translate(${960 - cam.fx * cam.z + jolt}px, ${540 - cam.fy * cam.z}px) scale(${cam.z})`,
			}}
		>
			<Img
				src={asset('scene_p3_02_austria_tags_serbia.png')}
				style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}}
			/>
			{stampPop > 0 ? (
				<div
					style={{
						position: 'absolute',
						left: KS_STAMP.x - 65,
						top: KS_STAMP.y - 65,
						width: 130,
						height: 130,
						rotate: '-12deg',
						scale: 1 + 0.8 * (1 - stampPop),
						opacity: Math.min(1, stampPop * 3) * 0.92,
						mixBlendMode: 'multiply',
					}}
				>
					<WarStamp d={130} />
				</div>
			) : null}
			{hideText ? null : (
				<>
					{/* Left-anchored beside the helmet (no room above it): attached to the Austrian, clear of every face */}
					<div
						style={{
							position: 'absolute',
							left: KS_AH_TAG.x,
							top: KS_AH_TAG.y,
							transform: `translateY(-50%) translateX(${(1 - ahTag) * -10}px)`,
							padding: '7px 16px',
							whiteSpace: 'nowrap',
							backgroundColor: 'rgba(9, 17, 26, 0.92)',
							border: '1px solid rgba(255, 241, 203, 0.62)',
							color: '#fff2ca',
							fontFamily: 'Arial, sans-serif',
							fontSize: 24,
							fontWeight: 800,
							letterSpacing: 3,
							opacity: ahTag,
						}}
					>
						AUSTRIA-HUNGARY
					</div>
					<div style={{position: 'absolute', left: KS_RS_TAG.x, top: KS_RS_TAG.y, width: 0, height: 0}}>
						<Tag text="SERBIA" opacity={rsTag} />
					</div>
				</>
			)}
		</div>
	);
};

/** A rectangle that shows a 1920×1080 layer scaled to cover it (like SC09's room avatar). */
const Fitted: React.FC<{
	readonly x: number;
	readonly y: number;
	readonly w: number;
	readonly h: number;
	readonly radius: number;
	readonly border: string | undefined;
	readonly children: React.ReactNode;
}> = ({x, y, w, h, radius, border, children}) => (
	<div
		style={{
			position: 'absolute',
			left: x,
			top: y,
			width: w,
			height: h,
			overflow: 'hidden',
			borderRadius: radius,
			boxShadow: border,
		}}
	>
		<div
			style={{
				position: 'absolute',
				left: w / 2 - 960,
				top: h / 2 - 540,
				width: 1920,
				height: 1080,
				scale: Math.max(w / 1920, h / 1080),
			}}
		>
			{children}
		</div>
	</div>
);

// ======================================================================
// World 3 — canonical Europe map (SC02 MapWorld: bg_euro_map_1914_verified.png + sc02-country-masks).
// ======================================================================
const verifiedMapPoint = (x: number, y: number) => ({x: (x / 1672) * 1920, y: (y / 941) * 1080});
const P_AHU_LABEL = verifiedMapPoint(658, 630); // country registry
const P_SERBIA = verifiedMapPoint(752, 722); // inside the painted Serbia region (qa/SC10/audit/serbia_point_check.png)
const P_FRONTIER = verifiedMapPoint(726, 684); // Serbia's northern tip on the AHU frontier (Belgrade)
const BALKAN_FOCUS = verifiedMapPoint(735, 690);

const RAILS = [
	{s: [1215, 300], c: [1000, 340], e: [775, 462], at: 820},
	{s: [1225, 430], c: [960, 450], e: [705, 515], at: 834},
	{s: [1200, 540], c: [1020, 545], e: [860, 568], at: 848},
].map((r) => {
	const s = verifiedMapPoint(r.s[0], r.s[1]);
	const c = verifiedMapPoint(r.c[0], r.c[1]);
	const e = verifiedMapPoint(r.e[0], r.e[1]);
	return {s, c, e, at: r.at, d: `M ${s.x} ${s.y} Q ${c.x} ${c.y} ${e.x} ${e.y}`, angle: Math.atan2(e.y - c.y, e.x - c.x)};
});

const mapCamera = (frame: number) => {
	if (frame < 650) {
		const z = interpolate(frame, [480, 650], [2.3, 2.42], clamp);
		return {z, fx: BALKAN_FOCUS.x, fy: BALKAN_FOCUS.y};
	}

	const t = interpolate(frame, [650, 715], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	return {
		z: 2.42 + (1 - 2.42) * t,
		fx: BALKAN_FOCUS.x + (960 - BALKAN_FOCUS.x) * t,
		fy: BALKAN_FOCUS.y + (540 - BALKAN_FOCUS.y) * t,
	};
};

const maskStyle = (name: string): React.CSSProperties => ({
	position: 'absolute',
	inset: 0,
	WebkitMaskImage: `url(${asset(`sc02-country-masks/${name}.png`)})`,
	maskImage: `url(${asset(`sc02-country-masks/${name}.png`)})`,
	WebkitMaskRepeat: 'no-repeat',
	maskRepeat: 'no-repeat',
	WebkitMaskSize: '100% 100%',
	maskSize: '100% 100%',
	WebkitMaskPosition: 'center',
	maskPosition: 'center',
	pointerEvents: 'none',
});

/** Exact border line of a country: the mask dilated minus the mask itself (no hand-drawn geometry). */
const MaskEdge: React.FC<{readonly name: string; readonly color: string; readonly width: number; readonly glow: number; readonly opacity: number}> = ({
	name,
	color,
	width,
	glow,
	opacity,
}) =>
	opacity <= 0.001 ? null : (
		<svg
			viewBox="0 0 1920 1080"
			preserveAspectRatio="none"
			style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity, pointerEvents: 'none'}}
		>
			<defs>
				<filter id={`sc10-edge-${name}`} x="0" y="0" width="1920" height="1080" filterUnits="userSpaceOnUse">
					<feMorphology in="SourceAlpha" operator="dilate" radius={width} result="dil" />
					<feComposite in="dil" in2="SourceAlpha" operator="out" result="ring" />
					<feFlood floodColor={color} result="col" />
					<feComposite in="col" in2="ring" operator="in" result="edge" />
					<feGaussianBlur in="edge" stdDeviation={glow} result="blur" />
					<feMerge>
						<feMergeNode in="blur" />
						<feMergeNode in="blur" />
						<feMergeNode in="edge" />
					</feMerge>
				</filter>
			</defs>
			<image
				href={asset(`sc02-country-masks/${name}.png`)}
				x={0}
				y={0}
				width={1920}
				height={1080}
				preserveAspectRatio="none"
				filter={`url(#sc10-edge-${name})`}
			/>
		</svg>
	);

const MapLabel: React.FC<{
	readonly x: number;
	readonly y: number;
	readonly z: number;
	readonly text: string;
	readonly opacity: number;
	readonly align: 'center' | 'left';
}> = ({x, y, z, text, opacity, align}) =>
	opacity <= 0.001 ? null : (
		<div
			style={{
				position: 'absolute',
				left: x,
				top: y,
				transformOrigin: '0 0',
				scale: 1 / z,
			}}
		>
			<div
				style={{
					position: 'absolute',
					left: 0,
					top: 0,
					transform: `translate(${align === 'center' ? '-50%' : '0'}, -50%) translateY(${(1 - opacity) * 8}px)`,
					padding: '6px 14px',
					whiteSpace: 'nowrap',
					backgroundColor: 'rgba(9, 17, 26, 0.9)',
					border: '1px solid rgba(255, 241, 203, 0.62)',
					color: '#fff2ca',
					fontFamily: 'Arial, sans-serif',
					fontSize: 22,
					fontWeight: 800,
					letterSpacing: 3,
					opacity,
				}}
			>
				{text}
			</div>
		</div>
	);

const MapWorld: React.FC<{readonly frame: number; readonly hideText: boolean}> = ({frame, hideText}) => {
	const {fps} = useVideoConfig();
	const cam = mapCamera(frame);
	const z = cam.z;

	// Austria-Hungary at war: exact fill + pulsing exact border.
	const ahuFill = interpolate(frame, [490, 505], [0, 0.38], clamp);
	const ahuEdge = interpolate(frame, [490, 505], [0, 1], clamp) * (0.65 + 0.35 * Math.sin((frame - 490) / 5));
	// Serbia: pin + frontier marker (no mask exists → no fill).
	const pinPop = frame >= 525 ? spring({frame: frame - 525, fps, config: {damping: 10, stiffness: 220}}) : 0;
	const pinRing = ((Math.max(0, frame - 525) % 45) / 45);
	const markerPop = frame >= 560 ? spring({frame: frame - 560, fps, config: {damping: 9, stiffness: 230}}) : 0;
	const markerRing = interpolate(frame, [560, 600], [0, 1], clamp);
	// Russia mobilises: exact fill sweeps east → west.
	const sweep = interpolate(frame, [805, 890], [1980, 560], {...clamp, easing: Easing.inOut(Easing.quad)});
	const russiaEdge = interpolate(frame, [880, 900], [0, 0.85], clamp);
	// Germany notices.
	const deuFill = interpolate(frame, [1065, 1085], [0, 0.14], clamp);
	const deuEdge = interpolate(frame, [1065, 1085], [0, 1], clamp) * (0.6 + 0.4 * Math.sin((frame - 1065) / 6));

	return (
		<div
			style={{
				position: 'absolute',
				left: 0,
				top: 0,
				width: 1920,
				height: 1080,
				transformOrigin: '0 0',
				transform: `translate(${960 - cam.fx * z}px, ${540 - cam.fy * z}px) scale(${z})`,
			}}
		>
			<Img
				src={asset('bg_euro_map_1914_verified.png')}
				style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block'}}
			/>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					background: 'linear-gradient(180deg, rgba(5,13,19,.40), rgba(5,13,19,.06) 50%, rgba(5,13,19,.35))',
				}}
			/>
			{/* Russia: mobilisation spreads east → west inside the exact mask */}
			{frame >= 805 ? (
				<div style={maskStyle('russia')}>
					<div
						style={{
							position: 'absolute',
							top: 0,
							bottom: 0,
							left: sweep,
							width: 2400,
							background: 'linear-gradient(90deg, rgba(99,149,187,0) 0px, rgba(99,149,187,.48) 160px)',
						}}
					/>
				</div>
			) : null}
			<MaskEdge name="russia" color="#9fd0f0" width={2} glow={3} opacity={russiaEdge} />
			{/* Austria-Hungary */}
			<div style={{...maskStyle('austria-hungary'), backgroundColor: '#c23a2c', opacity: ahuFill}} />
			<MaskEdge name="austria-hungary" color="#ff5a45" width={2.5} glow={5} opacity={ahuEdge} />
			{/* Germany (handoff) */}
			<div style={{...maskStyle('germany'), backgroundColor: '#8a8f94', opacity: deuFill}} />
			<MaskEdge name="germany" color="#e9c46a" width={2} glow={4} opacity={deuEdge} />

			<svg viewBox="0 0 1920 1080" preserveAspectRatio="none" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
				<defs>
					{RAILS.map((r, i) => {
						const draw = interpolate(frame, [r.at, r.at + 66], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
						return (
							<mask key={i} id={`sc10-rail-${i}`} maskUnits="userSpaceOnUse" x={0} y={0} width={1920} height={1080}>
								<path d={r.d} fill="none" stroke="#fff" strokeWidth={24} pathLength={1} strokeDasharray={`${draw} 2`} />
							</mask>
						);
					})}
				</defs>
				{/* Rail lines: troops move west by rail toward the frontier */}
				{RAILS.map((r, i) => {
					if (frame < r.at) {
						return null;
					}

					const head = interpolate(frame, [r.at + 62, r.at + 72], [0, 1], clamp);
					const deg = (r.angle * 180) / Math.PI;
					return (
						<g key={i}>
							<g mask={`url(#sc10-rail-${i})`}>
								<path d={r.d} fill="none" stroke="#0d1419" strokeWidth={8} strokeLinecap="round" />
								<path
									d={r.d}
									fill="none"
									stroke="#f3ead6"
									strokeWidth={3.5}
									strokeDasharray="12 9"
									strokeDashoffset={-(frame - r.at) * 1.6}
								/>
							</g>
							{head > 0 ? (
								<g transform={`translate(${r.e.x} ${r.e.y}) rotate(${deg}) scale(${head})`}>
									<path d="M 14 0 L -10 -12 L -5 0 L -10 12 Z" fill="#f3ead6" stroke="#0d1419" strokeWidth={4} strokeLinejoin="round" />
								</g>
							) : null}
						</g>
					);
				})}
				{/* Pressure widening: rings from Serbia */}
				{[920, 950, 980].map((at) => {
					if (frame < at || frame > at + 80) {
						return null;
					}

					const t = (frame - at) / 80;
					return (
						<circle
							key={at}
							cx={P_SERBIA.x}
							cy={P_SERBIA.y}
							r={30 + 1370 * Easing.out(Easing.quad)(t)}
							fill="none"
							stroke="#e04a3a"
							strokeWidth={6}
							opacity={0.85 * (1 - t)}
						/>
					);
				})}
				{/* Frontier marker ring */}
				{markerPop > 0 ? (
					<circle
						cx={P_FRONTIER.x}
						cy={P_FRONTIER.y}
						r={8 + 34 * markerRing}
						fill="none"
						stroke="#ff5a45"
						strokeWidth={3}
						opacity={1 - markerRing}
					/>
				) : null}
				{/* Serbia pin */}
				{pinPop > 0 ? (
					<g transform={`translate(${P_SERBIA.x} ${P_SERBIA.y}) scale(${pinPop})`}>
						<circle r={6 + 20 * pinRing} fill="none" stroke="#ff5a45" strokeWidth={2.5} opacity={1 - pinRing} />
						<circle r={7} fill="#e04a3a" stroke="#0d1419" strokeWidth={2.5} />
					</g>
				) : null}
			</svg>
			{/* Crossed sabres on the AHU–Serbia frontier */}
			{markerPop > 0 ? (
				<div
					style={{
						position: 'absolute',
						left: P_FRONTIER.x - 15,
						top: P_FRONTIER.y - 15,
						width: 30,
						height: 30,
						scale: markerPop,
						filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.6))',
					}}
				>
					<Sabres size={30} color="#0d1419" hilt="#d9b45a" />
				</div>
			) : null}
			{hideText ? null : (
				<>
					<MapLabel
						x={P_AHU_LABEL.x}
						y={P_AHU_LABEL.y}
						z={z}
						text="AUSTRIA-HUNGARY"
						opacity={interpolate(frame, [505, 515], [0, 1], clamp)}
						align="center"
					/>
					<MapLabel
						x={P_SERBIA.x + 18 / z}
						y={P_SERBIA.y}
						z={z}
						text="SERBIA"
						opacity={interpolate(frame, [535, 545], [0, 1], clamp)}
						align="left"
					/>
				</>
			)}
		</div>
	);
};

// ======================================================================
// Scene
// ======================================================================
export const SC10: React.FC = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const hideText = getInputProps().sc10HideText === true;
	const f9 = SC09_LAST_FRAME + frame;

	// ---------- Beat 1: chat ----------
	// `sc10HideStill` is a QA switch: it hides the frame-0 PNG so the live rebuild can be diffed against it.
	const stillOpacity = getInputProps().sc10HideStill === true ? 0 : interpolate(frame, [6, 24], [1, 0], clamp);
	const push = chatPush(f9);
	const bubbleScale = interpolate(frame, [40, 48], [1, 0], {...clamp, easing: Easing.in(Easing.back(2))});
	const fly = interpolate(frame, [40, 64], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const envX = ENVELOPE_START.x + (ENVELOPE_END.x - ENVELOPE_START.x) * fly;
	const envY = ENVELOPE_START.y + (ENVELOPE_END.y - ENVELOPE_START.y) * fly - 140 * Math.sin(fly * Math.PI);
	const envScale = 1 + 1.2 * fly;
	const cardDrop = interpolate(frame, [44, 66], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
	const declIn = frame >= 64 ? spring({frame: frame - 64, fps, config: {damping: 13, stiffness: 190}}) : 0;
	const sealOpen = interpolate(frame, [72, 84], [0, 1], {...clamp, easing: Easing.out(Easing.back(2))});
	const sabresPop = frame >= 76 ? spring({frame: frame - 76, fps, config: {damping: 10, stiffness: 220}}) : 0;
	const dateIn = interpolate(frame, [84, 94], [0, 1], clamp);
	const shakeAmp = interpolate(frame, [64, 70, 92], [0, 7, 0], clamp);
	const shakeX = shakeAmp * Math.sin(frame * 2.3);
	const shakeY = shakeAmp * Math.cos(frame * 3.1);
	const rsBounce = frame >= 80 ? -14 * Math.sin(Math.min(1, (frame - 80) / 10) * Math.PI) : 0;
	const pingRing = interpolate(frame, [80, 108], [0, 1], clamp);

	// ---------- Beat 1 → 2: attachment grows to full frame ----------
	const grow = interpolate(frame, [170, 215], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const pushAtGrow = chatPush(SC09_LAST_FRAME + 170);
	const thumbScreen = {
		x: 960 + (THUMB.x - 960) * pushAtGrow,
		y: 540 + (THUMB.y - 540) * pushAtGrow,
		w: THUMB.w * pushAtGrow,
		h: THUMB.h * pushAtGrow,
	};
	const exp = {
		x: thumbScreen.x * (1 - grow),
		y: thumbScreen.y * (1 - grow),
		w: thumbScreen.w + (1920 - thumbScreen.w) * grow,
		h: thumbScreen.h + (1080 - thumbScreen.h) * grow,
		r: 8 * (1 - grow),
	};

	// ---------- Map world ----------
	const mapOpacity = interpolate(frame, [462, 482], [0, 1], clamp);
	const stagePush = interpolate(frame, [715, 1140], [1, 1.025], clamp);

	// Russia
	const ruEnter = interpolate(frame, [715, 770], [700, 0], {...clamp, easing: Easing.out(Easing.cubic)});
	const ruHop = frame >= 800 && frame < 812 ? -18 * Math.sin(((frame - 800) / 12) * Math.PI) : 0;
	const ruTag = interpolate(frame, [780, 790], [0, 1], clamp);
	const mobilizes = interpolate(frame, [870, 882, 1000, 1012], [0, 1, 1, 0], clamp);

	// Germany
	const deEnter = interpolate(frame, [990, 1050], [-620, 0], {...clamp, easing: Easing.out(Easing.cubic)});
	const dePose = frame < 1050 ? (Math.floor(Math.max(0, frame - 990) / 7) % 2 === 0 ? 'step_01' : 'step_02') : 'idle';
	const deJolt = frame >= 1085 ? spring({frame: frame - 1085, fps, config: {damping: 9, stiffness: 170}}) : 1;
	const deTilt = frame >= 1085 ? -3 * (1 - deJolt) : 0;
	const deTag = interpolate(frame, [1060, 1070], [0, 1], clamp);

	const RU_H = 640;
	const RU_W = (1086 * RU_H) / 1448;
	const DE_H = 640;
	const DE_W = (1122 * DE_H) / 1402;

	return (
		<AbsoluteFill style={{backgroundColor: '#111a21', overflow: 'hidden'}}>
			{/* ================= World 1 — chat ================= */}
			{frame < 215 ? (
				<AbsoluteFill style={{translate: `${shakeX}px ${shakeY}px`, scale: push}}>
					{/* Header */}
					<div
						style={{
							position: 'absolute',
							left: 0,
							top: 0,
							width: 1920,
							height: HEADER_H,
							backgroundColor: '#0b1218',
							borderBottom: `3px solid ${RED}`,
							boxSizing: 'border-box',
						}}
					>
						{hideText ? null : (
							<div
								style={{
									position: 'absolute',
									left: 152,
									top: 0,
									height: HEADER_H,
									display: 'flex',
									alignItems: 'center',
									color: '#f5eddd',
									fontFamily: 'Georgia, serif',
									fontSize: 52,
									fontWeight: 700,
									letterSpacing: 1.5,
									textShadow: '0 3px 10px rgba(0,0,0,.45)',
								}}
							>
								JULY CRISIS
							</div>
						)}
						{MEMBERS.map((m, i) => {
							const at = 930 + i * 12;
							const pop = spring({frame: f9 - at, fps, config: {damping: 10, stiffness: 210}});
							const count = Math.min(99, 1 + Math.floor((f9 - at) / (5 + i)));
							return (
								<div key={m.key} style={{position: 'absolute', left: 1300 + i * 140, top: 16, scale: pop}}>
									<FaceAvatar src="scene_p3_01_group_chat_blowup.png" fx={m.x} fy={m.y} d={86} />
									<div style={{position: 'absolute', right: -14, top: -6}}>
										<Badge text={hideText ? '' : String(count)} scale={1} />
									</div>
								</div>
							);
						})}
					</div>

					{/* Tile A — Vienna */}
					<Tile x={TILE_A_X} width={TILE_SPLIT_W} bg="bg_austria_palace.png" bgWidth={1840}>
						<Actor
							centerX={AH_CENTER}
							bottom={ACTOR_BOTTOM}
							width={AH_W}
							height={ACTOR_H}
							offsetX={0}
							offsetY={0}
							tag="AUSTRIA-HUNGARY"
							tagOpacity={1}
							tagTop={ACTOR_H * 0.03}
							hideText={hideText}
						>
							<LayeredCharacter
								rig="austria-hungary-officer"
								pose="point"
								expression="stern"
								height={ACTOR_H}
								headTilt={-3 * (1 - spring({frame: f9 - 818, fps, config: {damping: 9, stiffness: 170}}))}
								flip={false}
							/>
						</Actor>
						{/* The sealed telegram, still being typed, then sent */}
						<ChatBubble
							x={AH_CENTER - 315}
							y={150}
							scale={spring({frame: f9 - 1010, fps, config: {damping: 12, stiffness: 190}}) * bubbleScale}
							origin="right bottom"
						>
							<Telegram />
							<div style={{display: 'flex', gap: 8, paddingLeft: 4}}>
								<TypingDots t={f9 - 1010} size={12} />
							</div>
						</ChatBubble>
					</Tile>

					{/* Tile B — Serbia */}
					<Tile x={TILE_B_X} width={TILE_SPLIT_W} bg="sc05_v7_balkan_bridge_clean.png" bgWidth={1672}>
						<Actor
							centerX={RS_CENTER}
							bottom={ACTOR_BOTTOM}
							width={RS_W}
							height={ACTOR_H}
							offsetX={0}
							offsetY={rsBounce + -14 * Math.sin(Math.min(1, (f9 - 806) / 10) * Math.PI)}
							tag="SERBIA"
							tagOpacity={1}
							tagTop={ACTOR_H * 0.03}
							hideText={hideText}
						>
							<Img
								src={asset('serbian_wwi_officer_countryball.png')}
								style={{position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'scaleX(-1)'}}
							/>
						</Actor>
						<div style={{position: 'absolute', right: 26, top: 22}}>
							<div
								style={{
									position: 'absolute',
									left: -40 * pingRing,
									top: -40 * pingRing,
									width: 34 + 80 * pingRing,
									height: 34 + 80 * pingRing,
									borderRadius: '50%',
									border: `4px solid ${RED}`,
									opacity: frame >= 80 ? 1 - pingRing : 0,
								}}
							/>
							<Badge text={hideText ? '' : '@'} scale={spring({frame: f9 - 272, fps, config: {damping: 12, stiffness: 200}})} />
						</div>
					</Tile>

					{/* Ultimatum card (SC09), dropping out once the reply has been answered */}
					{cardDrop < 1 ? (
						<div
							style={{
								position: 'absolute',
								left: 960 - 280,
								top: 330 + 80 * (1 - spring({frame: f9 - 400, fps, config: {damping: 14, stiffness: 160}})) + 820 * cardDrop,
								rotate: `${6 * cardDrop}deg`,
								width: 560,
								backgroundColor: PAPER,
								border: `4px solid ${INK}`,
								borderRadius: 16,
								boxShadow: '0 14px 34px rgba(0,0,0,.55)',
								padding: '18px 22px 14px',
								boxSizing: 'border-box',
							}}
						>
							<div style={{display: 'flex', alignItems: 'center', gap: 14}}>
								<Seal d={48} />
								<div
									style={{
										flex: 1,
										fontFamily: 'Georgia, serif',
										fontSize: 42,
										fontWeight: 700,
										color: INK,
										letterSpacing: 2,
										visibility: hideText ? 'hidden' : 'visible',
									}}
								>
									ULTIMATUM
								</div>
								<div
									style={{
										padding: '5px 12px',
										border: `3px solid ${RED}`,
										borderRadius: 10,
										color: RED,
										fontFamily: 'Arial, sans-serif',
										fontSize: 22,
										fontWeight: 800,
										letterSpacing: 1,
										visibility: hideText ? 'hidden' : 'visible',
									}}
								>
									48 HOURS
								</div>
							</div>
							<div style={{height: 3, backgroundColor: INK, opacity: 0.8, margin: '14px 0 6px'}} />
							{DEMANDS.map((d) => (
								<div
									key={d.text}
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: 14,
										height: 88,
										borderBottom: '2px dashed rgba(27,35,42,.3)',
									}}
								>
									{d.icon}
									<div
										style={{
											flex: 1,
											fontFamily: 'Georgia, serif',
											fontSize: 28,
											lineHeight: 1.15,
											color: INK,
											visibility: hideText ? 'hidden' : 'visible',
										}}
									>
										{d.text}
									</div>
									<div style={{width: 60, height: 60}}>
										<Stamp ok={d.ok} pop={1} />
									</div>
								</div>
							))}
							<div
								style={{
									display: 'flex',
									justifyContent: 'space-between',
									marginTop: 10,
									fontFamily: 'Arial, sans-serif',
									fontSize: 20,
									fontWeight: 700,
									letterSpacing: 1,
									color: 'rgba(27,35,42,.75)',
									visibility: hideText ? 'hidden' : 'visible',
								}}
							>
								<span>23 JULY 1914</span>
								<span style={{color: RED}}>SERBIA REPLIES · 25 JULY</span>
							</div>
						</div>
					) : null}

					{/* Typing pills from the other powers (SC09) */}
					{MEMBERS.slice(0, 3).map((m, i) => {
						const at = 960 + i * 18;
						const pop = spring({frame: f9 - at, fps, config: {damping: 11, stiffness: 220}});
						return (
							<div
								key={m.key}
								style={{
									position: 'absolute',
									left: 860 + (i % 2 === 0 ? 0 : 40),
									top: 160 + i * 54,
									display: 'flex',
									alignItems: 'center',
									gap: 8,
									scale: pop,
									transformOrigin: 'left center',
								}}
							>
								<FaceAvatar src="scene_p3_01_group_chat_blowup.png" fx={m.x} fy={m.y} d={46} />
								<div
									style={{
										height: 40,
										padding: '0 14px',
										borderRadius: 20,
										backgroundColor: 'rgba(246, 239, 224, 0.97)',
										border: `3px solid ${INK}`,
										display: 'flex',
										alignItems: 'center',
										gap: 7,
									}}
								>
									<TypingDots t={f9 - at} size={10} />
								</div>
							</div>
						);
					})}

					{/* Group avatar: SC08 room, collapsed (SC09 end state) */}
					<div
						style={{
							position: 'absolute',
							left: AVATAR.x,
							top: AVATAR.y,
							width: AVATAR.d,
							height: AVATAR.d,
							borderRadius: AVATAR.d / 2,
							overflow: 'hidden',
							boxShadow: `0 0 0 3px ${GOLD}`,
						}}
					>
						<div
							style={{
								position: 'absolute',
								left: AVATAR.d / 2 - 960,
								top: AVATAR.d / 2 - 540,
								width: 1920,
								height: 1080,
								scale: Math.max(AVATAR.d / 1920, AVATAR.d / 1080),
							}}
						>
							<Img
								src={asset('scene_p2_10_europe_shocked.png')}
								style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}}
							/>
							{ROOM_BUBBLES.map((b) => (
								<RoomBubble key={b.at} frame={SC08_LAST_FRAME + f9} at={b.at} x={b.x} y={b.y} />
							))}
						</div>
					</div>
					<div style={{position: 'absolute', left: AVATAR.x + 62, top: AVATAR.y - 6}}>
						<Badge text={hideText ? '' : '99+'} scale={spring({frame: f9 - 930, fps, config: {damping: 10, stiffness: 220}})} />
					</div>

					{/* The envelope is sent */}
					{frame >= 40 && frame < 66 ? (
						<div
							style={{
								position: 'absolute',
								left: envX - 35,
								top: envY - 26,
								scale: envScale,
								rotate: `${-8 * Math.sin(fly * Math.PI)}deg`,
								filter: 'drop-shadow(0 8px 12px rgba(0,0,0,.45))',
							}}
						>
							<Telegram />
						</div>
					) : null}

					{/* The declaration arrives: broken seal, crossed sabres, date, attachment */}
					{declIn > 0.001 ? (
						<div
							style={{
								position: 'absolute',
								left: DECL.x,
								top: DECL.y,
								width: DECL.w,
								height: DECL.h,
								backgroundColor: PAPER,
								border: `4px solid ${INK}`,
								borderRadius: 16,
								boxShadow: '0 16px 38px rgba(0,0,0,.6)',
								boxSizing: 'border-box',
								scale: declIn,
								opacity: Math.min(1, declIn * 2),
							}}
						>
							<div style={{position: 'absolute', left: 16, top: 12, width: 112, height: 112}}>
								<div style={{position: 'absolute', left: 0, top: 0, scale: sabresPop}}>
									<Sabres size={112} color={INK} hilt="#c9a032" />
								</div>
								<div style={{position: 'absolute', left: 32, top: 64}}>
									<BrokenSeal d={48} open={sealOpen} />
								</div>
							</div>
							<div
								style={{
									position: 'absolute',
									left: 146,
									top: 30,
									fontFamily: 'Georgia, serif',
									fontSize: 46,
									fontWeight: 700,
									color: RED,
									letterSpacing: 1.5,
									opacity: dateIn,
									translate: `${(1 - dateIn) * -10}px 0`,
									visibility: hideText ? 'hidden' : 'visible',
								}}
							>
								28 JULY 1914
							</div>
							<div
								style={{
									position: 'absolute',
									left: 146,
									top: 92,
									width: 380,
									height: 4,
									backgroundColor: INK,
									opacity: 0.75 * dateIn,
								}}
							/>
							{frame < 170 ? (
								<Fitted
									x={THUMB.x - DECL.x - 4}
									y={THUMB.y - DECL.y - 4}
									w={THUMB.w}
									h={THUMB.h}
									radius={8}
									border={`0 0 0 2px ${INK}`}
								>
									<KeyScene frame={0} hideText />
								</Fitted>
							) : null}
						</div>
					) : null}
				</AbsoluteFill>
			) : null}

			{/* ================= World 2 — key scene (expands from the attachment) ================= */}
			{frame >= 170 && frame < 484 ? (
				<Fitted x={exp.x} y={exp.y} w={exp.w} h={exp.h} radius={exp.r} border={grow < 1 ? `0 0 0 ${2 * (1 - grow)}px ${INK}` : undefined}>
					<KeyScene frame={Math.max(215, frame)} hideText={hideText} />
				</Fitted>
			) : null}

			{/* ================= World 3 — Europe map + actors ================= */}
			{frame >= 462 ? (
				<AbsoluteFill style={{opacity: mapOpacity}}>
					<AbsoluteFill style={{scale: stagePush, transformOrigin: '960px 1040px'}}>
						<MapWorld frame={frame} hideText={hideText} />
						<div style={{position: 'absolute', inset: 0, boxShadow: 'inset 0 0 180px rgba(0,0,0,.55)', pointerEvents: 'none'}} />
						{frame >= 715 ? (
							<Actor
								centerX={1680}
								bottom={36}
								width={RU_W}
								height={RU_H}
								offsetX={ruEnter}
								offsetY={ruHop}
								tag="RUSSIA"
								tagOpacity={ruTag}
								tagTop={RU_H * 0.02}
								hideText={hideText}
							>
								<Img
									src={asset('stoic_imperial_russian_officer_sprite.png')}
									style={{position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'scaleX(-1)'}}
								/>
							</Actor>
						) : null}
						{frame >= 990 ? (
							<Actor
								centerX={230}
								bottom={36}
								width={DE_W}
								height={DE_H}
								offsetX={deEnter}
								offsetY={0}
								tag="GERMANY"
								tagOpacity={deTag}
								tagTop={DE_H * 0.02}
								hideText={hideText}
							>
								<LayeredCharacter
									rig="germany-officer"
									pose={dePose}
									expression="stern"
									height={DE_H}
									headTilt={deTilt}
									flip={false}
								/>
							</Actor>
						) : null}
					</AbsoluteFill>
					{hideText ? null : <Card text="RUSSIA MOBILIZES" opacity={mobilizes} />}
				</AbsoluteFill>
			) : null}

			{/* Frame 0 = SC09's last frame */}
			{stillOpacity > 0 ? (
				<Img
					src={staticFile('qa/SC10/continuity/SC09_final_last_frame.png')}
					style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: stillOpacity}}
				/>
			) : null}
		</AbsoluteFill>
	);
};
