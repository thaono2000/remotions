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
import {LayeredCharacter, talkFlap} from '../../production/LayeredCharacter';

// SC08 — Breaking News: Europe Is Shocked (playbook V4 scene SC10; episode numbering = playbook − 2).
// Blueprint: reports/SC08_composition_blueprint.md (1050 frames, 4 visual worlds).

const clamp = {
	extrapolateLeft: 'clamp',
	extrapolateRight: 'clamp',
} as const;

const asset = (name: string) => staticFile(`assets/${name}`);

const GOLD = '#c9a568';

// Approximate position of Sarajevo on the SC07 exit map (bg_euro_map_v13, cover, 1920×1080).
const SARAJEVO = {x: 1110, y: 868};

const Card: React.FC<{
	readonly text: string;
	readonly support: string | null;
	readonly opacity: number;
	readonly supportOpacity: number;
}> = ({text, support, opacity, supportOpacity}) => (
	<>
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
			}}
		>
			{text}
		</div>
		{support === null ? null : (
			<div
				style={{
					position: 'absolute',
					left: 120,
					top: 162,
					padding: '10px 20px',
					backgroundColor: 'rgba(13, 21, 28, 0.7)',
					color: '#eee5d3',
					fontFamily: 'Georgia, serif',
					fontSize: 30,
					lineHeight: 1.3,
					textShadow: '0 2px 8px rgba(0,0,0,.4)',
					opacity: supportOpacity,
				}}
			>
				{support}
			</div>
		)}
	</>
);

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

/** Grounded actor slot: canvas-sized box standing on the panel floor, with contact shadow and tag. */
const Actor: React.FC<{
	readonly centerX: number;
	readonly bottom: number;
	readonly width: number;
	readonly height: number;
	readonly offsetX: number;
	readonly opacity: number;
	readonly tag: string;
	readonly tagOpacity: number;
	readonly hideText: boolean;
	readonly children: React.ReactNode;
}> = ({centerX, bottom, width, height, offsetX, opacity, tag, tagOpacity, hideText, children}) => (
	<div
		style={{
			position: 'absolute',
			left: centerX - width / 2 + offsetX,
			bottom,
			width,
			height,
			opacity,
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
				background: 'radial-gradient(ellipse, rgba(0,0,0,.48) 0%, rgba(0,0,0,.2) 50%, transparent 74%)',
			}}
		/>
		{children}
		{hideText ? null : (
			<div style={{position: 'absolute', left: 0, right: 0, top: height * 0.03}}>
				<Tag text={tag} opacity={tagOpacity} />
			</div>
		)}
	</div>
);

/**
 * Pose swap (not a morph): a hard cut to the new pose at `swapAt`. Any partial-opacity frame
 * shows both silhouettes at once (double head/arms), so there is no fade.
 */
const PoseSwap: React.FC<{
	readonly frame: number;
	readonly rig: string;
	readonly height: number;
	readonly from: {pose: string; expression: string};
	readonly to: {pose: string; expression: string};
	readonly swapAt: number;
	readonly headTilt: number;
}> = ({frame, rig, height, from, to, swapAt, headTilt}) => {
	const current = frame < swapAt ? from : to;
	return (
		<div style={{position: 'absolute', inset: 0}}>
			<LayeredCharacter
				rig={rig}
				pose={current.pose}
				expression={current.expression}
				height={height}
				headTilt={frame < swapAt ? 0 : headTilt}
				flip={false}
			/>
		</div>
	);
};

/** City panel: background cropped (not rescaled) as the panel narrows; slow push. */
const Panel: React.FC<{
	readonly frame: number;
	readonly bg: string;
	readonly x: number;
	readonly width: number;
	readonly divider: boolean;
	readonly children: React.ReactNode;
}> = ({frame, bg, x, width, divider, children}) => {
	if (x >= 1920 || x + width <= 0) {
		return null;
	}

	const push = interpolate(frame, [330, 766], [1.02, 1.08], clamp);
	return (
		<div
			style={{
				position: 'absolute',
				left: x,
				top: 0,
				width,
				height: 1080,
				overflow: 'hidden',
				borderLeft: divider ? `6px solid ${GOLD}` : undefined,
				boxSizing: 'border-box',
			}}
		>
			<Img
				src={asset(bg)}
				style={{
					position: 'absolute',
					left: (width - 1920) / 2,
					top: 0,
					width: 1920,
					height: 1080,
					objectFit: 'cover',
					scale: push,
				}}
			/>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					background: 'linear-gradient(180deg, rgba(8,12,16,.28), rgba(8,12,16,0) 35%, rgba(8,12,16,.12))',
				}}
			/>
			{children}
		</div>
	);
};

const Bubble: React.FC<{readonly frame: number; readonly at: number; readonly x: number; readonly y: number}> = ({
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
				border: '3px solid #1b232a',
				boxShadow: '0 6px 16px rgba(0,0,0,.35)',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				gap: 9,
				scale: pop,
				transformOrigin: 'left bottom',
			}}
		>
			{[0, 1, 2].map((i) => (
				<div
					key={i}
					style={{
						width: 12,
						height: 12,
						borderRadius: 6,
						backgroundColor: '#1b232a',
						opacity: 0.35 + 0.65 * (0.5 + 0.5 * Math.sin((frame - at) / 3 - i * 1.1)),
					}}
				/>
			))}
		</div>
	);
};

// Screen positions (top-left) at the last frame, when the room layer is scaled 1.10 about the
// centre. They are converted to unscaled layer coordinates so the bubbles stay pinned to the
// art while the camera pushes. Placed beside heads, never over faces.
const ROOM_END_SCALE = 1.1;
const toLayer = (s: number, c: number) => c + (s - c) / ROOM_END_SCALE;
const BUBBLES = [
	{at: 880, x: 1470, y: 150},
	{at: 905, x: 690, y: 205},
	{at: 930, x: 1150, y: 300},
	{at: 990, x: 330, y: 330},
	{at: 1000, x: 1590, y: 240},
	{at: 1010, x: 980, y: 150},
	{at: 1022, x: 520, y: 470},
	{at: 1034, x: 1290, y: 410},
].map((b) => ({at: b.at, x: toLayer(b.x, 960), y: toLayer(b.y, 540)}));

export const SC08: React.FC = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const hideText = getInputProps().sc08HideText === true;

	// ---------- Beat 1: inherited SC07 map → push to Sarajevo → flash ----------
	const mapScale = interpolate(frame, [18, 62], [1, 1.9], {...clamp, easing: Easing.in(Easing.cubic)});
	const exitStillOpacity = interpolate(frame, [6, 30], [1, 0], clamp);
	const flash = interpolate(frame, [52, 62, 74], [0, 0.9, 0], clamp);

	// ---------- Beats 2–3: Sarajevo newsstand ----------
	const sarScale =
		frame < 80
			? interpolate(frame, [62, 80], [1.32, 1.08], {...clamp, easing: Easing.out(Easing.cubic)})
			: interpolate(frame, [80, 200, 330], [1.08, 1.12, 1.18], clamp);
	const sarPan = interpolate(frame, [200, 330], [0, -6], {...clamp, easing: Easing.inOut(Easing.quad)});
	const sarajevoCard = interpolate(frame, [84, 96, 318, 330], [0, 1, 1, 0], clamp);
	const sarajevoSupport = interpolate(frame, [210, 222, 318, 330], [0, 1, 1, 0], clamp);

	// ---------- Beats 4–5: capitals ----------
	const wipe = interpolate(frame, [330, 344], [0, 100], {...clamp, easing: Easing.inOut(Easing.quad)});
	const split = interpolate(frame, [450, 474], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const slide = interpolate(frame, [570, 594], [0, -1920], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const viennaW = 1920 - 960 * split;
	const berlinX = 1920 - 960 * split + slide;

	const viennaEnter = interpolate(frame, [330, 352], [-60, 0], {...clamp, easing: Easing.out(Easing.cubic)});
	// Revealed by the wipe; no opacity fade (a half-transparent actor reads as a ghost).
	const viennaOpacity = 1;
	const viennaJolt = spring({frame: frame - 372, fps, config: {damping: 9, stiffness: 170}});

	const germanTalking = frame >= 500 && frame < 560;
	const germanExpr = germanTalking ? talkFlap(frame, 'sc10-de', /* seed kept from first render: keeps the mouth-flap identical */ 'talking', 'stern') : 'stern';

	const frenchJolt = spring({frame: frame - 612, fps, config: {damping: 9, stiffness: 170}});
	// Already standing in his panel when the Paris | St Petersburg pair slides in (no ghost fade).
	const russiaEnter = 0;
	const russiaOpacity = 1;

	const capitalsOpacity = interpolate(frame, [750, 766], [1, 0], clamp);

	// ---------- Beat 6: Europe reacts ----------
	const roomOpacity = interpolate(frame, [750, 766], [0, 1], clamp);
	const roomScale = interpolate(frame, [750, 1049], [1.04, ROOM_END_SCALE], clamp);
	const roomCard = interpolate(frame, [790, 802], [0, 1], clamp);

	return (
		<AbsoluteFill style={{backgroundColor: '#17232b', overflow: 'hidden'}}>
			{/* Beat 1 — inherited exit world of SC07 */}
			{frame < 80 ? (
				<AbsoluteFill style={{scale: mapScale, transformOrigin: `${SARAJEVO.x}px ${SARAJEVO.y}px`}}>
					<Img
						src={asset('bg_euro_map_v13.png')}
						style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}}
					/>
					<div
						style={{
							position: 'absolute',
							inset: 0,
							background:
								'linear-gradient(90deg, rgba(12,22,30,.78), rgba(12,22,30,.38) 58%, rgba(12,22,30,.18))',
						}}
					/>
					{exitStillOpacity > 0 ? (
						<Img
							src={staticFile('qa/SC07/v5_final/SC07_final_last_frame.png')}
							style={{
								position: 'absolute',
								inset: 0,
								width: '100%',
								height: '100%',
								opacity: exitStillOpacity,
							}}
						/>
					) : null}
				</AbsoluteFill>
			) : null}

			{/* Beats 2–3 — Sarajevo newsstand */}
			{frame >= 58 && frame < 346 ? (
				<AbsoluteFill style={{opacity: frame < 62 ? 0 : 1}}>
					<Img
						src={asset('scene_p2_09_newspaper_breaking_news.png')}
						style={{
							position: 'absolute',
							inset: 0,
							width: '100%',
							height: '100%',
							objectFit: 'cover',
							scale: sarScale,
							translate: `${sarPan}% 0`,
							transformOrigin: '38% 35%',
						}}
					/>
					{hideText ? null : (
						<Card
							text="SARAJEVO!"
							support="28 June 1914. The news spreads."
							opacity={sarajevoCard}
							supportOpacity={sarajevoSupport}
						/>
					)}
				</AbsoluteFill>
			) : null}

			{/* Beats 4–5 — capitals (one split-frame world) */}
			{frame >= 330 && frame < 766 ? (
				<AbsoluteFill style={{clipPath: `inset(0 ${100 - wipe}% 0 0)`, opacity: capitalsOpacity}}>
					<Panel frame={frame} bg="bg_vienna_1914.png" x={slide} width={viennaW} divider={false}>
						<Actor
							centerX={viennaW / 2}
							bottom={36}
							width={573}
							height={860}
							offsetX={viennaEnter}
							opacity={viennaOpacity}
							tag="VIENNA"
							tagOpacity={interpolate(frame, [360, 370], [0, 1], clamp)}
							hideText={hideText}
						>
							<PoseSwap
								frame={frame}
								rig="austria-hungary-officer"
								height={860}
								from={{pose: 'idle', expression: 'stern'}}
								to={{pose: 'react', expression: 'wary'}}
								swapAt={372}
								headTilt={frame >= 372 ? -3 * (1 - viennaJolt) : 0}
							/>
						</Actor>
					</Panel>
					<Panel frame={frame} bg="bg_berlin_1914.png" x={berlinX} width={960} divider>
						<Actor
							centerX={480}
							bottom={36}
							width={656}
							height={820}
							offsetX={0}
							opacity={1}
							tag="BERLIN"
							tagOpacity={interpolate(frame, [482, 492], [0, 1], clamp)}
							hideText={hideText}
						>
							<PoseSwap
								frame={frame}
								rig="germany-officer"
								height={820}
								from={{pose: 'idle', expression: 'stern'}}
								to={{pose: 'talk', expression: germanExpr}}
								swapAt={500}
								headTilt={germanTalking ? 1.2 * Math.sin(frame / 4) : 0}
							/>
						</Actor>
					</Panel>
					<Panel frame={frame} bg="bg_paris_1914.png" x={1920 + slide} width={960} divider>
						<Actor
							centerX={480}
							bottom={36}
							width={573}
							height={860}
							offsetX={0}
							opacity={1}
							tag="PARIS"
							tagOpacity={interpolate(frame, [600, 610], [0, 1], clamp)}
							hideText={hideText}
						>
							<PoseSwap
								frame={frame}
								rig="france-officer"
								height={860}
								from={{pose: 'idle', expression: 'stern'}}
								to={{pose: 'react', expression: 'surprised'}}
								swapAt={612}
								headTilt={frame >= 612 ? -4 * (1 - frenchJolt) : 0}
							/>
						</Actor>
					</Panel>
					<Panel frame={frame} bg="bg_st_petersburg_1914.png" x={2880 + slide} width={960} divider>
						<Actor
							centerX={480}
							bottom={36}
							width={645}
							height={860}
							offsetX={russiaEnter}
							opacity={russiaOpacity}
							tag="ST PETERSBURG"
							tagOpacity={interpolate(frame, [630, 640], [0, 1], clamp)}
							hideText={hideText}
						>
							<Img
								src={asset('stoic_imperial_russian_officer_sprite.png')}
								style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}
							/>
						</Actor>
					</Panel>
				</AbsoluteFill>
			) : null}

			{/* Beat 6 — Europe reacts */}
			{frame >= 750 ? (
				<AbsoluteFill style={{opacity: roomOpacity}}>
					<AbsoluteFill style={{scale: roomScale}}>
						<Img
							src={asset('scene_p2_10_europe_shocked.png')}
							style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}}
						/>
						{BUBBLES.map((b) => (
							<Bubble key={b.at} frame={frame} at={b.at} x={b.x} y={b.y} />
						))}
					</AbsoluteFill>
					{hideText ? null : <Card text="EUROPE REACTS." support={null} opacity={roomCard} supportOpacity={0} />}
				</AbsoluteFill>
			) : null}

			{/* Impact flash: map → Sarajevo */}
			{flash > 0 ? <AbsoluteFill style={{backgroundColor: '#fffaf0', opacity: flash}} /> : null}
		</AbsoluteFill>
	);
};
