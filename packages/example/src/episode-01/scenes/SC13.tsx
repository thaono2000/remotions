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

// SC13 — Belgium Is Invaded, Britain Puts Down the Tea (playbook V4 scene SC15; episode numbering = playbook − 2).
// Blueprint: reports/SC13_composition_blueprint.md (1050 frames, 3 visual worlds + inherited SC12 frame).
// World 1: scene_p3_07_belgium_invaded.png (painted, card only).
// World 2: bg_london_dockyard.png + Britain rig (tea → startled → point → rally), grounded, tag in the same layer.
// World 3: scene_p3_08_britain_spits_tea.png (painted, no overlay of any kind).

const clamp = {
	extrapolateLeft: 'clamp',
	extrapolateRight: 'clamp',
} as const;

const asset = (name: string) => staticFile(`assets/${name}`);

const GOLD = '#c9a568';
const FLASH = '#fffaf0'; // same colour as SC12's exit flash

// Both key scenes are 1672×941.
const SRC_W = 1672;
const SRC_H = 941;

type Win = {x: number; y: number; w: number};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpWin = (a: Win, b: Win, t: number): Win => ({x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t)});

/** Same window, scaled by `k` around its own centre (slow push inside a fixed shot). */
const pushWin = (w: Win, k: number): Win => {
	const h = (w.w * 9) / 16;
	const nw = w.w / k;
	const nh = (nw * 9) / 16;
	return {x: w.x + (w.w - nw) / 2, y: w.y + (h - nh) / 2, w: nw};
};

// ======================================================================
// Text (SC08/SC11 typography)
// ======================================================================
const Card: React.FC<{
	readonly lines: string[];
	readonly support: string | null;
	readonly side: 'left' | 'right';
	readonly opacity: number;
	readonly supportOpacity: number;
}> = ({lines, support, side, opacity, supportOpacity}) => {
	const dir = side === 'left' ? -1 : 1;
	return (
		<div
			style={{
				position: 'absolute',
				top: 44,
				...(side === 'left' ? {left: 56} : {right: 56}),
				display: 'flex',
				flexDirection: 'column',
				alignItems: side === 'left' ? 'flex-start' : 'flex-end',
				gap: 10,
			}}
		>
			<div
				style={{
					padding: '16px 26px',
					backgroundColor: 'rgba(13, 21, 28, 0.78)',
					borderLeft: side === 'left' ? `7px solid ${GOLD}` : undefined,
					borderRight: side === 'right' ? `7px solid ${GOLD}` : undefined,
					color: '#f5eddd',
					fontFamily: 'Georgia, serif',
					fontSize: 52,
					fontWeight: 700,
					letterSpacing: 1.2,
					lineHeight: 1.12,
					textAlign: side,
					textShadow: '0 3px 10px rgba(0,0,0,.45)',
					opacity,
					translate: `${(1 - opacity) * 40 * dir}px 0`,
				}}
			>
				{lines.map((l) => (
					<div key={l}>{l}</div>
				))}
			</div>
			{support === null ? null : (
				<div
					style={{
						padding: '10px 20px',
						backgroundColor: 'rgba(13, 21, 28, 0.72)',
						color: '#eee5d3',
						fontFamily: 'Georgia, serif',
						fontSize: 30,
						lineHeight: 1.3,
						textShadow: '0 2px 8px rgba(0,0,0,.4)',
						opacity: supportOpacity,
						translate: `${(1 - supportOpacity) * 24 * dir}px 0`,
					}}
				>
					{support}
				</div>
			)}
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

// ======================================================================
// Key-scene camera: shows the source window `win` full frame.
// ======================================================================
const KeyShot: React.FC<{
	readonly src: string;
	readonly win: Win;
	readonly dx: number;
	readonly dy: number;
}> = ({src, win, dx, dy}) => {
	const s = 1920 / win.w;
	return (
		<AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#0d1419'}}>
			<Img
				src={asset(src)}
				style={{
					position: 'absolute',
					left: 0,
					top: 0,
					width: SRC_W,
					height: SRC_H,
					transformOrigin: '0 0',
					transform: `translate(${-win.x * s + dx}px, ${-win.y * s + dy}px) scale(${s})`,
				}}
			/>
		</AbsoluteFill>
	);
};

// ======================================================================
// Fixed geometry
// ======================================================================
// SC12 exit: the head of the solid red arrow, just across the German–Belgian border (screen px).
const SC12_ARROW_HEAD = {x: 1000, y: 530};

// p3_07 (source px). Flash clears on the marching column; the camera then follows the march
// direction (left → right) to the Belgian civilian, the BELGIQUE sign and the mother and child.
const P7_IN: Win = {x: 140, y: 110, w: 1250};
const P7_OPEN: Win = {x: 70, y: 70, w: 1440};
const P7_SUBJ: Win = {x: 680, y: 175, w: 992};

// p3_08 (source px). Spit window: the Union-flag top hat sits upper-left, at about the same screen
// place as the rig's top hat in the dockyard shot (the link between the two drawings of Britain);
// the spray flies right toward the newspaper. Then the pull-back to the full image.
const P8_SPIT: Win = {x: 343, y: 125, w: 1100};
const P8_FULL: Win = {x: 0, y: 0, w: SRC_W};

// Dockyard world (screen px at scale 1 = cover). The camera scales the whole world, actor
// included, about a point on Britain's ground line, so the boots never leave the frame.
const DOCK_ORIGIN = {x: 760, y: 1012};
const GB_H = 800;
const GB_W = (1086 * GB_H) / 1448;
const GB_X = 600; // centre
const GB_FEET = 1012; // in-layer y of the soles

// Funnel tops of the warship in the cover-scaled plate (screen px at scale 1).
const FUNNELS = [
	{x: 1024, y: 300},
	{x: 1080, y: 262},
	{x: 1138, y: 222},
];

/** Restrained smoke drift from the funnels: soft, low-opacity, right → left, looping. */
const Smoke: React.FC<{readonly frame: number}> = ({frame}) => (
	<>
		{FUNNELS.flatMap((f, fi) =>
			[0, 1].map((k) => {
				const period = 150;
				const t = (((frame + fi * 47 + k * 75) % period) + period) % period / period;
				const size = 70 + 150 * t;
				return (
					<div
						key={`${fi}-${k}`}
						style={{
							position: 'absolute',
							left: f.x - 150 * t - size / 2,
							top: f.y - 120 * t - size / 2,
							width: size,
							height: size * 0.7,
							borderRadius: '50%',
							background: 'radial-gradient(ellipse, rgba(64,66,70,.9) 0%, rgba(64,66,70,0) 70%)',
							opacity: 0.26 * Math.sin(Math.PI * t),
							filter: 'blur(10px)',
						}}
					/>
				);
			}),
		)}
	</>
);

export const SC13: React.FC = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const props = getInputProps();
	const hideText = props.sc13HideText === true;
	const hideStill = props.sc13HideStill === true;

	// ---------- Beat 1: SC12 last frame → flash → Belgian town ----------
	const stillScale = interpolate(frame, [0, 8], [1, 1.1], {...clamp, easing: Easing.in(Easing.quad)});
	const flash =
		frame < 8
			? interpolate(frame, [0, 8], [0, 1], clamp)
			: interpolate(frame, [8, 28], [1, 0], {...clamp, easing: Easing.out(Easing.quad)});
	let p7Win: Win;
	if (frame < 30) {
		p7Win = lerpWin(P7_IN, P7_OPEN, interpolate(frame, [8, 30], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)}));
	} else if (frame < 112) {
		p7Win = lerpWin(P7_OPEN, P7_SUBJ, interpolate(frame, [48, 112], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)}));
	} else {
		p7Win = pushWin(P7_SUBJ, interpolate(frame, [112, 194], [1, 1.025], clamp));
	}

	const card1 = interpolate(frame, [116, 136], [0, 1], {...clamp, easing: Easing.out(Easing.quad)});

	// ---------- Whip pan west (to London) ----------
	const whip = interpolate(frame, [180, 194], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
	const whipBlur = frame >= 180 && frame < 194 ? 26 * Math.sin(Math.PI * whip) : 0;

	// ---------- Dockyard camera (beats 2, 4, 5, 6) ----------
	let dz: number;
	if (frame < 480) {
		dz = interpolate(frame, [180, 300], [1.12, 1.135], clamp);
	} else if (frame < 810) {
		dz = interpolate(frame, [480, 810], [1.135, 1.16], clamp);
	} else if (frame < 990) {
		dz = interpolate(frame, [810, 990], [1.16, 1.0], {...clamp, easing: Easing.inOut(Easing.cubic)});
	} else {
		dz = interpolate(frame, [990, 1049], [1.0, 1.006], clamp);
	}

	// ---------- Britain: hard-cut pose swaps (no crossfade) ----------
	let gbPose: string;
	let gbExpr: string | null;
	let swapAt = -1;
	let tiltSign = 1;
	if (frame < 480) {
		gbPose = 'tea';
		gbExpr = null; // fixed head: the cup touches the face
	} else if (frame < 545) {
		gbPose = 'startled';
		gbExpr = 'startled';
		swapAt = 480;
		tiltSign = -1;
	} else if (frame < 625) {
		gbPose = 'point';
		gbExpr = 'stern';
		swapAt = 545;
	} else if (frame < 700) {
		gbPose = 'rally';
		gbExpr = 'stern';
		swapAt = 625;
	} else if (frame < 780) {
		// Britain declares (while the ultimatum line reads): open-hand gesture + mouth flap.
		gbPose = 'explain';
		gbExpr = talkFlap(frame, 'sc13-gb', 'talking', 'stern');
		swapAt = 700;
	} else {
		gbPose = 'rally';
		gbExpr = 'stern';
		swapAt = 780;
	}

	const jolt = swapAt >= 0 ? spring({frame: frame - swapAt, fps, config: {damping: 9, stiffness: 180}}) : 1;
	const gbTilt = gbExpr === null ? 0 : 3 * tiltSign * (1 - jolt);
	const tagGb = interpolate(frame, [200, 212, 970, 986], [0, 1, 1, 0], clamp);

	// ---------- Beat 3: the news hits — tea spit ----------
	const shakeAmp = interpolate(frame, [300, 314], [7, 0], clamp);
	const shake = frame >= 300 && frame < 314 ? shakeAmp * Math.sin((frame - 300) * 2.4) : 0;
	let p8Win: Win;
	if (frame < 354) {
		p8Win = pushWin(P8_SPIT, interpolate(frame, [300, 354], [1, 1.02], clamp));
	} else if (frame < 414) {
		p8Win = lerpWin(
			pushWin(P8_SPIT, 1.02),
			P8_FULL,
			interpolate(frame, [354, 414], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)}),
		);
	} else {
		p8Win = pushWin(P8_FULL, interpolate(frame, [414, 480], [1, 1.012], clamp));
	}

	// ---------- Beat 5: 4 AUG ----------
	const card2 = interpolate(frame, [664, 684, 958, 976], [0, 1, 1, 0], clamp);
	const card2Support = interpolate(frame, [700, 716, 958, 976], [0, 1, 1, 0], clamp);

	const showDock = (frame >= 180 && frame < 300) || frame >= 480;

	return (
		<AbsoluteFill style={{backgroundColor: '#0d1419', overflow: 'hidden'}}>
			{/* ================= World 1 — scene_p3_07 Belgian town (beat 1) ================= */}
			{frame >= 6 && frame < 194 ? (
				<AbsoluteFill
					style={{
						translate: `${whip * 1920}px 0`,
						filter: whipBlur > 0.5 ? `blur(${whipBlur}px)` : undefined,
					}}
				>
					<KeyShot src="scene_p3_07_belgium_invaded.png" win={p7Win} dx={0} dy={0} />
					{hideText ? null : (
						<Card lines={['BELGIUM: NEUTRAL']} support={null} side="left" opacity={card1} supportOpacity={0} />
					)}
				</AbsoluteFill>
			) : null}

			{/* ================= World 2 — London dockyard + Britain (beats 2, 4, 5, 6) ================= */}
			{showDock ? (
				<AbsoluteFill
					style={{
						overflow: 'hidden',
						translate: frame < 194 ? `${(whip - 1) * 1920}px 0` : undefined,
						filter: whipBlur > 0.5 ? `blur(${whipBlur}px)` : undefined,
					}}
				>
					<AbsoluteFill style={{scale: dz, transformOrigin: `${DOCK_ORIGIN.x}px ${DOCK_ORIGIN.y}px`}}>
						<Img
							src={asset('bg_london_dockyard.png')}
							style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}}
						/>
						<Smoke frame={frame} />
						<div
							style={{
								position: 'absolute',
								inset: 0,
								background: 'linear-gradient(180deg, rgba(8,12,16,.22), rgba(8,12,16,0) 38%, rgba(8,12,16,.14))',
							}}
						/>
						{/* Britain: grounded on the quay, contact shadow stretched away from the haze (light at left) */}
						<div
							style={{
								position: 'absolute',
								left: GB_X - GB_W / 2,
								top: GB_FEET - GB_H,
								width: GB_W,
								height: GB_H,
							}}
						>
							<div
								style={{
									position: 'absolute',
									left: '24%',
									width: '60%',
									bottom: -16,
									height: 36,
									borderRadius: '50%',
									background:
										'radial-gradient(ellipse at 44% 50%, rgba(0,0,0,.5) 0%, rgba(0,0,0,.24) 48%, transparent 72%)',
								}}
							/>
							<LayeredCharacter
								rig="britain-officer"
								pose={gbPose}
								expression={gbExpr}
								height={GB_H}
								headTilt={gbTilt}
								flip={false}
							/>
							{hideText ? null : (
								<div style={{position: 'absolute', left: 0, right: 0, top: GB_H * 0.03}}>
									<Tag text="BRITAIN" opacity={tagGb} />
								</div>
							)}
						</div>
					</AbsoluteFill>
					{hideText || frame < 600 ? null : (
						<Card
							lines={['4 AUG —', 'BRITAIN ENTERS THE WAR']}
							support="Germany refused Britain's ultimatum over Belgium."
							side="right"
							opacity={card2}
							supportOpacity={card2Support}
						/>
					)}
				</AbsoluteFill>
			) : null}

			{/* ================= World 3 — scene_p3_08 the tea spit (beat 3) ================= */}
			{frame >= 300 && frame < 480 ? (
				<KeyShot src="scene_p3_08_britain_spits_tea.png" win={p8Win} dx={shake} dy={shake * 0.5} />
			) : null}

			{/* ================= Frame 0 = SC12's last frame; pushed into the arrow head under the flash ================= */}
			{frame < 9 && !hideStill ? (
				<AbsoluteFill style={{scale: stillScale, transformOrigin: `${SC12_ARROW_HEAD.x}px ${SC12_ARROW_HEAD.y}px`}}>
					<Img
						src={staticFile('qa/SC13/continuity/SC12_final_last_frame.png')}
						style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}
					/>
				</AbsoluteFill>
			) : null}
			{flash > 0 ? <AbsoluteFill style={{backgroundColor: FLASH, opacity: flash}} /> : null}
		</AbsoluteFill>
	);
};
