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

// SC11 — Germany Declares War on Russia and France (playbook V4 scene SC13; episode numbering = playbook − 2).
// Blueprint: reports/SC11_composition_blueprint.md (1080 frames, 3 visual worlds + inherited SC10 frame).

const clamp = {
	extrapolateLeft: 'clamp',
	extrapolateRight: 'clamp',
} as const;

const asset = (name: string) => staticFile(`assets/${name}`);

const GOLD = '#c9a568';
const RED = '#b3261e';

// Both key scenes are 1672×941.
const SRC_W = 1672;
const SRC_H = 941;

type Win = {x: number; y: number; w: number};

const lerpWin = (a: Win, b: Win, t: number): Win => ({
	x: a.x + (b.x - a.x) * t,
	y: a.y + (b.y - a.y) * t,
	w: a.w + (b.w - a.w) * t,
});

/** Window of a `z` push that keeps source point (cx, cy) fixed on screen, starting from the cover framing. */
const zoomWin = (z: number, cx: number, cy: number): Win => {
	const coverY = (SRC_H - (SRC_W * 9) / 16) / 2;
	return {x: cx * (1 - 1 / z), y: cy * (1 - 1 / z) + coverY / z, w: SRC_W / z};
};

/** Same window, scaled by `k` around its own centre (slow push inside a fixed shot). */
const pushWin = (w: Win, k: number): Win => {
	const h = (w.w * 9) / 16;
	const nw = w.w / k;
	const nh = (nw * 9) / 16;
	return {x: w.x + (w.w - nw) / 2, y: w.y + (h - nh) / 2, w: nw};
};

// ======================================================================
// Text
// ======================================================================
/** Date card: SC08 typography, two lines so it stays clear of helmets, faces and landmarks. */
const Card: React.FC<{readonly lines: [string, string]; readonly opacity: number}> = ({lines, opacity}) => (
	<div
		style={{
			position: 'absolute',
			left: 56,
			top: 36,
			padding: '16px 26px',
			backgroundColor: 'rgba(13, 21, 28, 0.78)',
			borderLeft: `7px solid ${GOLD}`,
			color: '#f5eddd',
			fontFamily: 'Georgia, serif',
			fontSize: 50,
			fontWeight: 700,
			letterSpacing: 1.2,
			lineHeight: 1.12,
			textShadow: '0 3px 10px rgba(0,0,0,.45)',
			opacity,
			translate: `${(1 - opacity) * -40}px 0`,
		}}
	>
		<div>{lines[0]}</div>
		<div>{lines[1]}</div>
	</div>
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

// ======================================================================
// Key-scene camera: shows the source window `win` full frame. Children are placed in source px
// (inside the same transformed layer as the art), so tags stay pinned to the painted figures.
// ======================================================================
const KeyShot: React.FC<{
	readonly src: string;
	readonly win: Win;
	readonly dx: number;
	readonly dy: number;
	readonly children?: React.ReactNode;
}> = ({src, win, dx, dy, children}) => {
	const s = 1920 / win.w;
	return (
		<AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#0d1419'}}>
			<div
				style={{
					position: 'absolute',
					left: 0,
					top: 0,
					width: SRC_W,
					height: SRC_H,
					transformOrigin: '0 0',
					transform: `translate(${-win.x * s + dx}px, ${-win.y * s + dy}px) scale(${s})`,
				}}
			>
				<Img src={asset(src)} style={{position: 'absolute', inset: 0, width: SRC_W, height: SRC_H}} />
				{children}
			</div>
		</AbsoluteFill>
	);
};

/** Tag anchored to a source point of a key scene (bottom-centre of the tag), counter-scaled to a constant screen size. */
const SceneTag: React.FC<{
	readonly x: number;
	readonly y: number;
	readonly s: number;
	readonly text: string;
	readonly opacity: number;
}> = ({x, y, s, text, opacity}) =>
	opacity <= 0.001 ? null : (
		<div style={{position: 'absolute', left: x, top: y, transformOrigin: '0 0', scale: 1 / s}}>
			<div style={{position: 'absolute', left: 0, top: 14, width: 0, height: 0}}>
				<Tag text={text} opacity={opacity} />
			</div>
		</div>
	);

// ======================================================================
// Split world (Paris | Berlin): grounded rig actors.
// ======================================================================
const DIV_X = 954;
const DIV_W = 12;
const BERLIN_X = DIV_X + DIV_W;
const PANEL_W = 954;
const FLOOR = 40; // feet at y 1040

const FR_H = 800;
const FR_W = (1024 * FR_H) / 1536;
const FR_X = 340; // centre, Paris panel
const DE_H = 820;
const DE_W = (1122 * DE_H) / 1402;
const DE_X = 600; // centre, Berlin panel

/** Grounded actor slot: canvas-sized box standing on the cobbles, contact shadow and tag (from SC08). */
const Actor: React.FC<{
	readonly centerX: number;
	readonly width: number;
	readonly height: number;
	readonly offsetX: number;
	readonly tag: string;
	readonly tagOpacity: number;
	readonly hideText: boolean;
	readonly children: React.ReactNode;
}> = ({centerX, width, height, offsetX, tag, tagOpacity, hideText, children}) => (
	<div
		style={{
			position: 'absolute',
			left: centerX - width / 2 + offsetX,
			bottom: FLOOR,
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
		{children}
		{hideText ? null : (
			<div style={{position: 'absolute', left: 0, right: 0, top: height * 0.03}}>
				<Tag text={tag} opacity={tagOpacity} />
			</div>
		)}
	</div>
);

/** City panel: the plate at 1920×1080 cover, shifted so the landmark sits where it should; slow push. */
const Panel: React.FC<{
	readonly frame: number;
	readonly bg: string;
	readonly x: number;
	readonly imageLeft: number;
	readonly shake: number;
	readonly children: React.ReactNode;
}> = ({frame, bg, x, imageLeft, shake, children}) => {
	const push = interpolate(frame, [480, 900], [1.0, 1.02], clamp);
	return (
		<div
			style={{
				position: 'absolute',
				left: x,
				top: 0,
				width: PANEL_W,
				height: 1080,
				overflow: 'hidden',
			}}
		>
			<div style={{position: 'absolute', inset: 0, translate: `${shake}px ${shake * 0.6}px`}}>
				<Img
					src={asset(bg)}
					style={{
						position: 'absolute',
						left: imageLeft,
						top: 0,
						width: 1920,
						height: 1080,
						scale: push,
						transformOrigin: `${-imageLeft + PANEL_W / 2}px 1040px`,
					}}
				/>
				<div
					style={{
						position: 'absolute',
						inset: 0,
						background: 'linear-gradient(180deg, rgba(8,12,16,.30), rgba(8,12,16,0) 35%, rgba(8,12,16,.12))',
					}}
				/>
				{children}
			</div>
		</div>
	);
};

/** Soft-edged right→left wipe: the incoming layer is visible right of the moving edge. */
const wipeMask = (edge: number): React.CSSProperties => {
	const g = `linear-gradient(90deg, transparent ${edge - 70}px, black ${edge + 70}px)`;
	return {WebkitMaskImage: g, maskImage: g};
};

// ======================================================================
// Fixed geometry (source px)
// ======================================================================
// p3_04 war room
const P4_CENTER = {x: 836, y: 470};
const P4_PUSH_POINT = {x: 836, y: 313}; // screen ≈ (960, 360), between the two men
const P4_GERMAN_TAG = {x: 606, y: 74}; // just above the Pickelhaube spike
const P4_RUSSIAN_TAG = {x: 1205, y: 102}; // just above the peaked cap
const P4_GERMAN_CLOSE: Win = {x: 150, y: 40, w: 960};
const P4_RUSSIAN_CLOSE: Win = {x: 760, y: 60, w: 912};
// p3_05 declaration: every window stays inside x 190–1500 → the Ottoman officer, fez and flag
// (x ≥ 1525) and the British figure (x < 190) are never in frame.
const P5_WIDE: Win = {x: 190, y: 0, w: 1310};
const P5_MAP: Win = {x: 770, y: 0, w: 700};

// SC10 exit: the gap between the two officers, where Russia's rail lines reach Germany's border.
const SC10_PUSH_ORIGIN = {x: 840, y: 560};

export const SC11: React.FC = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const props = getInputProps();
	const hideText = props.sc11HideText === true;
	const hideStill = props.sc11HideStill === true;

	// ---------- Beat 1: SC10 last frame → war room ----------
	const stillScale = interpolate(frame, [4, 22], [1, 1.32], {...clamp, easing: Easing.in(Easing.cubic)});
	const flash = interpolate(frame, [12, 22, 36], [0, 0.85, 0], clamp);
	const settle = interpolate(frame, [22, 70], [1.08, 1.0], {...clamp, easing: Easing.out(Easing.cubic)});
	const drift = interpolate(frame, [70, 150], [1.0, 1.02], clamp);
	const tagDe = interpolate(frame, [40, 50, 136, 146], [0, 1, 1, 0], clamp);
	const tagRu = interpolate(frame, [52, 62, 136, 146], [0, 1, 1, 0], clamp);

	// ---------- Beat 2: shot / reverse shot ----------
	const gPush = interpolate(frame, [150, 210], [1, 1.03], clamp);
	const rPush = interpolate(frame, [210, 300], [1, 1.03], clamp);
	const joltAmp = interpolate(frame, [300, 310], [8, 0], clamp);
	const jolt = frame >= 300 && frame < 310 ? joltAmp * Math.sin((frame - 300) * 2.6) : 0;

	// ---------- Beat 3: 1 AUG ----------
	const b3z = interpolate(frame, [300, 480], [1.0, 1.04], clamp);
	const card1 = interpolate(frame, [330, 352, 470, 482], [0, 1, 1, 0], clamp);

	let p4Win: Win;
	if (frame < 70) {
		p4Win = zoomWin(settle, P4_CENTER.x, P4_CENTER.y);
	} else if (frame < 150) {
		p4Win = zoomWin(drift, P4_CENTER.x, P4_CENTER.y);
	} else if (frame < 210) {
		p4Win = pushWin(P4_GERMAN_CLOSE, gPush);
	} else if (frame < 300) {
		p4Win = pushWin(P4_RUSSIAN_CLOSE, rPush);
	} else {
		p4Win = zoomWin(b3z, P4_PUSH_POINT.x, P4_PUSH_POINT.y);
	}

	// ---------- Beat 4: split world, France arrives, Germany pivots ----------
	const wipe1 = interpolate(frame, [480, 504], [1920 + 80, -80], {...clamp, easing: Easing.inOut(Easing.quad)});
	const frEnter = interpolate(frame, [512, 584], [-900, 0], {...clamp, easing: Easing.out(Easing.quad)});
	const frStep = Math.floor(Math.max(0, frame - 512) / 7) % 2 === 0 ? 'step_01' : 'step_02';
	const frPose = frame < 584 ? frStep : frame < 760 ? 'arms_crossed' : 'point';
	const frJolt = frame >= 760 ? spring({frame: frame - 760, fps, config: {damping: 9, stiffness: 180}}) : 1;
	const frTilt = frame >= 760 ? -3 * (1 - frJolt) : 0;

	const dePivot = frame >= 640;
	const deTalking = frame >= 650 && frame < 740;
	let dePose: string;
	let deExpr: string;
	if (frame < 640) {
		dePose = 'angry';
		deExpr = 'shouting';
	} else if (frame < 750) {
		dePose = 'present';
		deExpr = deTalking ? talkFlap(frame, 'sc11-de', 'talking', 'stern') : 'stern';
	} else {
		dePose = 'angry';
		deExpr = 'shouting';
	}

	const deFlip = dePivot;
	const pivotJolt = frame >= 640 ? spring({frame: frame - 640, fps, config: {damping: 9, stiffness: 180}}) : 1;
	const shoutJolt = frame >= 750 ? spring({frame: frame - 750, fps, config: {damping: 8, stiffness: 200}}) : 1;
	const deTilt = frame >= 750 ? 3 * (1 - shoutJolt) : frame >= 640 ? 3 * (1 - pivotJolt) : 0;

	const tagDeSplit = interpolate(frame, [506, 516], [0, 1], clamp);
	const tagFr = interpolate(frame, [592, 602], [0, 1], clamp);

	// ---------- Beat 5: 3 AUG ----------
	const card2 = interpolate(frame, [768, 790, 888, 900], [0, 1, 1, 0], clamp);
	const shakeAmp = interpolate(frame, [750, 770], [4, 0], clamp);
	const shake = frame >= 750 && frame < 770 ? shakeAmp * Math.sin((frame - 750) * 2.3) : 0;
	const divRed = interpolate(frame, [760, 776, 800], [0, 1, 0], clamp);

	// ---------- Beat 6: declaration → wall map ----------
	const wipe2 = interpolate(frame, [900, 924], [1920 + 80, -80], {...clamp, easing: Easing.inOut(Easing.quad)});
	// Podium readable 912–~990, push 950–1050, then a slow 1.5 % drift on the wall map to the last frame.
	const toMap = interpolate(frame, [950, 1050], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const mapDrift = interpolate(frame, [1050, 1079], [1, 1.015], clamp);
	const p5Win = pushWin(lerpWin(P5_WIDE, P5_MAP, toMap), mapDrift);

	const p4Scale = 1920 / p4Win.w;

	return (
		<AbsoluteFill style={{backgroundColor: '#0d1419', overflow: 'hidden'}}>
			{/* ================= World 1 — scene_p3_04 war room (beats 1–3) ================= */}
			{frame >= 20 && frame < 504 ? (
				<AbsoluteFill>
					<KeyShot src="scene_p3_04_germany_threatens_russia.png" win={p4Win} dx={jolt} dy={jolt * 0.5}>
						{hideText ? null : (
							<>
								<SceneTag x={P4_GERMAN_TAG.x} y={P4_GERMAN_TAG.y} s={p4Scale} text="GERMANY" opacity={tagDe} />
								<SceneTag x={P4_RUSSIAN_TAG.x} y={P4_RUSSIAN_TAG.y} s={p4Scale} text="RUSSIA" opacity={tagRu} />
							</>
						)}
					</KeyShot>
					{hideText ? null : <Card lines={['1 AUG —', 'WAR WITH RUSSIA']} opacity={card1} />}
				</AbsoluteFill>
			) : null}

			{/* ================= World 2 — Paris | Berlin split (beats 4–5) ================= */}
			{frame >= 480 && frame < 924 ? (
				<AbsoluteFill style={frame < 504 ? wipeMask(wipe1) : undefined}>
					<Panel frame={frame} bg="bg_paris_1914.png" x={0} imageLeft={-500} shake={shake}>
						{frame >= 512 ? (
							<Actor
								centerX={FR_X}
								width={FR_W}
								height={FR_H}
								offsetX={frEnter}
								tag="FRANCE"
								tagOpacity={tagFr}
								hideText={hideText}
							>
								<LayeredCharacter
									rig="france-officer"
									pose={frPose}
									expression="stern"
									height={FR_H}
									headTilt={frTilt}
									flip={false}
								/>
							</Actor>
						) : null}
					</Panel>
					<div
						style={{
							position: 'absolute',
							left: DIV_X,
							top: 0,
							width: DIV_W,
							height: 1080,
							backgroundColor: GOLD,
							boxShadow: '0 0 10px rgba(0,0,0,.6)',
						}}
					>
						{divRed > 0 ? (
							<div
								style={{
									position: 'absolute',
									inset: 0,
									backgroundColor: RED,
									opacity: divRed,
									boxShadow: `0 0 ${24 * divRed}px rgba(224,74,58,${divRed})`,
								}}
							/>
						) : null}
					</div>
					<Panel frame={frame} bg="bg_berlin_1914.png" x={BERLIN_X} imageLeft={-966} shake={-shake}>
						<Actor
							centerX={DE_X}
							width={DE_W}
							height={DE_H}
							offsetX={0}
							tag="GERMANY"
							tagOpacity={tagDeSplit}
							hideText={hideText}
						>
							<LayeredCharacter
								rig="germany-officer"
								pose={dePose}
								expression={deExpr}
								height={DE_H}
								headTilt={deTilt}
								flip={deFlip}
							/>
						</Actor>
					</Panel>
					{hideText ? null : <Card lines={['3 AUG —', 'WAR WITH FRANCE']} opacity={card2} />}
				</AbsoluteFill>
			) : null}

			{/* ================= World 3 — scene_p3_05 declaration → wall map (beat 6) ================= */}
			{frame >= 900 ? (
				<AbsoluteFill style={frame < 924 ? wipeMask(wipe2) : undefined}>
					<KeyShot src="scene_p3_05_germany_declares_war.png" win={p5Win} dx={0} dy={0} />
				</AbsoluteFill>
			) : null}

			{/* ================= Frame 0 = SC10's last frame; pushed toward the frontier, then flash ================= */}
			{frame < 22 && !hideStill ? (
				<AbsoluteFill style={{scale: stillScale, transformOrigin: `${SC10_PUSH_ORIGIN.x}px ${SC10_PUSH_ORIGIN.y}px`}}>
					<Img
						src={staticFile('qa/SC11/continuity/SC10_final_last_frame.png')}
						style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}
					/>
				</AbsoluteFill>
			) : null}
			{flash > 0 ? <AbsoluteFill style={{backgroundColor: '#fffaf0', opacity: flash}} /> : null}
		</AbsoluteFill>
	);
};
