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

// SC09 — July Crisis: The Group Chat Explodes (playbook V4 scene SC11; episode numbering = playbook − 2).
// Blueprint: reports/SC09_composition_blueprint.md (1110 frames, 2 visual worlds).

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

// ---------- Chat world geometry ----------
const HEADER_H = 120;
const AVATAR = {x: 40, y: 14, d: 92};
const TILE_TOP = 140;
const TILE_H = 904;
const TILE_A_X = 40;
const TILE_FULL_W = 1840;
const TILE_SPLIT_W = 900;
const TILE_B_X = 980;
const ACTOR_H = 760;
const ACTOR_BOTTOM = 40;
const AH_W = (1024 * ACTOR_H) / 1536;
const RS_W = (1086 * ACTOR_H) / 1448;
const RS_CENTER = 560; // inside tile B (screen x 1540)

// ---------- SC08 room (inherited exit world) ----------
// Copied from SC08 so the live layer is identical to SC08's last frame.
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
const SC08_LAST_FRAME = 1049;

// Faces in scene_p3_01_group_chat_blowup.png (native 1672×941 px) for the chat avatars.
const MEMBERS = [
	{key: 'gb', x: 150, y: 500},
	{key: 'de', x: 370, y: 290},
	{key: 'ru', x: 1060, y: 300},
	{key: 'fr', x: 1430, y: 380},
];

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

/** SC08 typing bubble, unchanged (`frame` is SC08's frame number). */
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

/** Grounded actor slot: canvas-sized box standing on the tile floor, with contact shadow and tag. */
const Actor: React.FC<{
	readonly centerX: number;
	readonly width: number;
	readonly offsetX: number;
	readonly offsetY: number;
	readonly tag: string;
	readonly tagOpacity: number;
	readonly hideText: boolean;
	readonly children: React.ReactNode;
}> = ({centerX, width, offsetX, offsetY, tag, tagOpacity, hideText, children}) => (
	<div
		style={{
			position: 'absolute',
			left: centerX - width / 2 + offsetX,
			bottom: ACTOR_BOTTOM,
			width,
			height: ACTOR_H,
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
			<div style={{position: 'absolute', left: 0, right: 0, top: ACTOR_H * 0.03 + offsetY}}>
				<Tag text={tag} opacity={tagOpacity} />
			</div>
		)}
	</div>
);

/** A member tile of the chat window. The background keeps a fixed size, so narrowing crops it. */
const Tile: React.FC<{
	readonly x: number;
	readonly width: number;
	readonly bg: string;
	readonly bgWidth: number;
	readonly children: React.ReactNode;
}> = ({x, width, bg, bgWidth, children}) => {
	if (x >= 1920 || x + width <= 0) {
		return null;
	}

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

/** Round crop of a face from a 1672×941 key-scene image. */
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

// ---------- Ink-style glyphs (UI icons inside the chat, not props on a painted scene) ----------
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
		{/* Handcuffs: two cuffs on a diagonal, joined by a short chain */}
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

const Seal: React.FC<{readonly d: number}> = ({d}) => (
	<svg width={d} height={d} viewBox="0 0 44 44">
		<path
			d="M22 2 L27 7 L34 5 L35 12 L41 16 L38 22 L41 28 L35 32 L34 39 L27 37 L22 42 L17 37 L10 39 L9 32 L3 28 L6 22 L3 16 L9 12 L10 5 L17 7 Z"
			fill={RED}
			stroke={INK}
			strokeWidth={2.5}
		/>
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

/** Rounded chat bubble with an ink outline. */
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
	{icon: <IconPropaganda />, text: 'Stop anti-Austrian propaganda', at: 428, stampAt: 752, ok: true},
	{icon: <IconArrest />, text: 'Arrest the plotters', at: 454, stampAt: 778, ok: true},
	{icon: <IconInquiry />, text: 'Austrian officials join the inquiry', at: 480, stampAt: 806, ok: false},
];

export const SC09: React.FC = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const hideText = getInputProps().sc09HideText === true;

	// ---------- Beat 1: inherited room → group avatar ----------
	const stillOpacity = interpolate(frame, [6, 24], [1, 0], clamp);
	const collapse = interpolate(frame, [48, 100], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const roomX = interpolate(collapse, [0, 1], [0, AVATAR.x]);
	const roomY = interpolate(collapse, [0, 1], [0, AVATAR.y]);
	const roomW = interpolate(collapse, [0, 1], [1920, AVATAR.d]);
	const roomH = interpolate(collapse, [0, 1], [1080, AVATAR.d]);
	const roomRadius = interpolate(collapse, [0.6, 1], [0, AVATAR.d / 2], clamp);
	const roomFit = Math.max(roomW / 1920, roomH / 1080);
	const roomZoom = interpolate(collapse, [0, 1], [ROOM_END_SCALE, 1]);
	const roomBorder = interpolate(collapse, [0.7, 1], [0, 3], clamp);
	const titleWipe = interpolate(frame, [104, 118], [0, 100], {...clamp, easing: Easing.out(Easing.quad)});

	// ---------- Austria-Hungary ----------
	const walk = interpolate(frame, [72, 140], [-1100, 0], {...clamp, easing: Easing.out(Easing.cubic)});
	const ahPose =
		frame < 140
			? Math.floor(Math.max(0, frame - 72) / 7) % 2 === 0
				? 'step_01'
				: 'step_02'
			: frame < 186
				? 'idle'
				: frame < 390
					? 'point'
					: frame < 570
						? 'talk'
						: frame < 818
							? 'arms_crossed'
							: 'point';
	const lastSwap = frame >= 818 ? 818 : frame >= 186 && frame < 390 ? 186 : -1;
	const ahJolt = lastSwap < 0 ? 1 : spring({frame: frame - lastSwap, fps, config: {damping: 9, stiffness: 170}});
	const ahTilt = lastSwap < 0 ? 0 : -3 * (1 - ahJolt);
	const ahTag = interpolate(frame, [150, 160], [0, 1], clamp);

	// ---------- Split: Serbia slides in ----------
	const split = interpolate(frame, [240, 266], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const tileAW = interpolate(split, [0, 1], [TILE_FULL_W, TILE_SPLIT_W]);
	const tileBX = interpolate(split, [0, 1], [1920 + 20, TILE_B_X]);
	const ahCenter = tileAW * 0.42;
	const ping = frame >= 272 ? spring({frame: frame - 272, fps, config: {damping: 12, stiffness: 200}}) : 0;
	const pingRing = interpolate(frame, [272, 300], [0, 1], clamp);
	const rsJoltAt = frame >= 806 ? 806 : 272;
	const rsBounce =
		frame >= 272 ? -14 * Math.sin(Math.min(1, (frame - rsJoltAt) / 10) * Math.PI) : 0;
	const rsTag = interpolate(frame, [284, 294], [0, 1], clamp);

	// ---------- Beat 2 message: newspaper + @SERBIA ----------
	const msgIn = frame >= 200 ? spring({frame: frame - 200, fps, config: {damping: 12, stiffness: 190}}) : 0;
	const msgOut = interpolate(frame, [384, 396], [1, 0], {...clamp, easing: Easing.in(Easing.quad)});
	const msgScale = msgIn * msgOut;

	// ---------- Beat 3: ultimatum card ----------
	const cardIn = frame >= 400 ? spring({frame: frame - 400, fps, config: {damping: 14, stiffness: 160}}) : 0;
	const cardShake = frame >= 806 && frame < 828 ? 6 * Math.sin((frame - 806) * 1.9) * (1 - (frame - 806) / 22) : 0;
	const replyStamp = interpolate(frame, [744, 754], [0, 1], clamp);

	// ---------- Beat 4: Serbia typing ----------
	const rsTyping = frame >= 660 && frame < 744 ? spring({frame: frame - 660, fps, config: {damping: 11, stiffness: 220}}) : 0;

	// ---------- Beat 5: the chat explodes ----------
	const shakeAmp = interpolate(frame, [930, 950, 1010], [0, 5, 0], clamp);
	const shakeX = shakeAmp * Math.sin(frame * 2.3);
	const shakeY = shakeAmp * Math.cos(frame * 3.1);
	const alert = interpolate(frame, [930, 942], [0, 1], clamp);
	const groupCount = frame < 930 ? null : frame < 1000 ? String(8 + Math.floor((frame - 930) * 1.3)) : '99+';
	const groupBadge = frame >= 930 ? spring({frame: frame - 930, fps, config: {damping: 10, stiffness: 220}}) : 0;
	const telegramIn = frame >= 1010 ? spring({frame: frame - 1010, fps, config: {damping: 12, stiffness: 190}}) : 0;
	const push = interpolate(frame, [150, 1110], [1, 1.015], clamp);

	return (
		<AbsoluteFill style={{backgroundColor: '#111a21', overflow: 'hidden'}}>
			{/* World 2 — the JULY CRISIS group chat (the window shakes as one layer) */}
			<AbsoluteFill style={{translate: `${shakeX}px ${shakeY}px`, scale: push}}>
				{/* Header bar */}
				<div
					style={{
						position: 'absolute',
						left: 0,
						top: 0,
						width: 1920,
						height: HEADER_H,
						backgroundColor: '#0b1218',
						borderBottom: `3px solid ${alert > 0.5 ? RED : GOLD}`,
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
								clipPath: `inset(0 ${100 - titleWipe}% 0 0)`,
							}}
						>
							JULY CRISIS
						</div>
					)}
					{/* Members pile in */}
					{MEMBERS.map((m, i) => {
						const at = 930 + i * 12;
						if (frame < at) {
							return null;
						}

						const pop = spring({frame: frame - at, fps, config: {damping: 10, stiffness: 210}});
						const count = Math.min(99, 1 + Math.floor((frame - at) / (5 + i)));
						return (
							<div
								key={m.key}
								style={{
									position: 'absolute',
									left: 1300 + i * 140,
									top: 16,
									scale: pop,
								}}
							>
								<FaceAvatar src="scene_p3_01_group_chat_blowup.png" fx={m.x} fy={m.y} d={86} />
								<div style={{position: 'absolute', right: -14, top: -6}}>
									<Badge text={hideText ? '' : String(count)} scale={1} />
								</div>
							</div>
						);
					})}
				</div>

				{/* Tile A — Vienna */}
				<Tile x={TILE_A_X} width={tileAW} bg="bg_austria_palace.png" bgWidth={TILE_FULL_W}>
					<Actor
						centerX={ahCenter}
						width={AH_W}
						offsetX={walk}
						offsetY={0}
						tag="AUSTRIA-HUNGARY"
						tagOpacity={ahTag}
						hideText={hideText}
					>
						<LayeredCharacter
							rig="austria-hungary-officer"
							pose={ahPose}
							expression="stern"
							height={ACTOR_H}
							headTilt={ahTilt}
							flip={false}
						/>
					</Actor>
					{/* Beat 2 message: the Sarajevo paper + @SERBIA */}
					<ChatBubble x={ahCenter + 120} y={110} scale={msgScale} origin="left bottom">
						<div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
							<div
								style={{
									position: 'relative',
									width: 220,
									height: 110,
									overflow: 'hidden',
									borderRadius: 8,
									border: `2px solid ${INK}`,
								}}
							>
								<Img
									src={asset('scene_p2_10_europe_shocked.png')}
									style={{
										position: 'absolute',
										left: -720 * 0.458,
										top: -640 * 0.458,
										width: 1672 * 0.458,
										height: 941 * 0.458,
										maxWidth: 'none',
									}}
								/>
							</div>
							{hideText ? null : (
								<div
									style={{
										fontFamily: 'Arial, sans-serif',
										fontSize: 34,
										fontWeight: 800,
										color: '#1d4f8f',
										letterSpacing: 1,
									}}
								>
									@SERBIA
								</div>
							)}
						</div>
					</ChatBubble>
					{/* Beat 5: A-H is typing a sealed telegram (declaration cue, content not shown) */}
					<ChatBubble x={ahCenter - 315} y={150} scale={telegramIn} origin="right bottom">
						<Telegram />
						<div style={{display: 'flex', gap: 8, paddingLeft: 4}}>
							<TypingDots t={frame - 1010} size={12} />
						</div>
					</ChatBubble>
				</Tile>

				{/* Tile B — Serbia */}
				<Tile x={tileBX} width={TILE_SPLIT_W} bg="sc05_v7_balkan_bridge_clean.png" bgWidth={1672}>
					<Actor
						centerX={RS_CENTER}
						width={RS_W}
						offsetX={0}
						offsetY={rsBounce}
						tag="SERBIA"
						tagOpacity={rsTag}
						hideText={hideText}
					>
						<Img
							src={asset('serbian_wwi_officer_countryball.png')}
							style={{position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'scaleX(-1)'}}
						/>
					</Actor>
					{/* Ping: Serbia has been tagged */}
					{frame >= 272 ? (
						<div style={{position: 'absolute', right: 26, top: 22}}>
							<div
								style={{
									position: 'absolute',
									left: 17 - 17 - 40 * pingRing,
									top: 17 - 17 - 40 * pingRing,
									width: 34 + 80 * pingRing,
									height: 34 + 80 * pingRing,
									borderRadius: '50%',
									border: `4px solid ${RED}`,
									opacity: 1 - pingRing,
								}}
							/>
							<Badge text={hideText ? '' : '@'} scale={ping} />
						</div>
					) : null}
					{/* Beat 4: Serbia is typing… */}
					<ChatBubble x={RS_CENTER - 300} y={122} scale={rsTyping} origin="right bottom">
						<div style={{display: 'flex', gap: 9, padding: '6px 4px'}}>
							<TypingDots t={frame - 660} size={12} />
						</div>
					</ChatBubble>
				</Tile>

				{/* Beat 3–5: the ultimatum card, a message from Austria-Hungary */}
				{cardIn > 0.001 ? (
					<div
						style={{
							position: 'absolute',
							left: 960 - 280 + cardShake,
							top: 330 + 80 * (1 - cardIn),
							width: 560,
							opacity: Math.min(1, cardIn * 2),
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
						{DEMANDS.map((d) => {
							const rowIn = interpolate(frame, [d.at, d.at + 10], [0, 1], {...clamp, easing: Easing.out(Easing.quad)});
							const stampPop =
								frame >= d.stampAt ? spring({frame: frame - d.stampAt, fps, config: {damping: 11, stiffness: 240}}) : 0;
							return (
								<div
									key={d.text}
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: 14,
										height: 88,
										borderBottom: '2px dashed rgba(27,35,42,.3)',
										opacity: rowIn,
										translate: `${(1 - rowIn) * -10}px 0`,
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
										{stampPop > 0 ? <Stamp ok={d.ok} pop={stampPop} /> : null}
									</div>
								</div>
							);
						})}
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
							<span style={{opacity: replyStamp, color: RED}}>SERBIA REPLIES · 25 JULY</span>
						</div>
					</div>
				) : null}

				{/* Beat 5: typing pills from the other powers, in the gap above the card */}
				{MEMBERS.slice(0, 3).map((m, i) => {
					const at = 960 + i * 18;
					if (frame < at) {
						return null;
					}

					const pop = spring({frame: frame - at, fps, config: {damping: 11, stiffness: 220}});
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
								<TypingDots t={frame - at} size={10} />
							</div>
						</div>
					);
				})}

				{/* World 1 — SC08's room, live, collapsing into the group avatar */}
				<div
					style={{
						position: 'absolute',
						left: roomX,
						top: roomY,
						width: roomW,
						height: roomH,
						borderRadius: roomRadius,
						overflow: 'hidden',
						boxShadow: roomBorder > 0 ? `0 0 0 ${roomBorder}px ${GOLD}` : undefined,
					}}
				>
					<div
						style={{
							position: 'absolute',
							left: roomW / 2 - 960,
							top: roomH / 2 - 540,
							width: 1920,
							height: 1080,
							scale: roomFit * roomZoom,
						}}
					>
						<Img
							src={asset('scene_p2_10_europe_shocked.png')}
							style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}}
						/>
						{ROOM_BUBBLES.map((b) => (
							<RoomBubble key={b.at} frame={SC08_LAST_FRAME + frame} at={b.at} x={b.x} y={b.y} />
						))}
					</div>
				</div>
				{groupCount === null ? null : (
					<div style={{position: 'absolute', left: AVATAR.x + 62, top: AVATAR.y - 6}}>
						<Badge text={hideText ? '' : groupCount} scale={groupBadge} />
					</div>
				)}
			</AbsoluteFill>

			{/* Frame 0 = SC08's last frame */}
			{stillOpacity > 0 ? (
				<Img
					src={staticFile('qa/SC09/continuity/SC08_final_last_frame.png')}
					style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: stillOpacity}}
				/>
			) : null}
		</AbsoluteFill>
	);
};
