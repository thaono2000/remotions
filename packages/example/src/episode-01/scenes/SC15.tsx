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

// SC15 — The Marne: the Quick War Fails (playbook V4 scene SC17; episode numbering = playbook − 2).
// Blueprint: reports/SC15_composition_blueprint.md (1170 frames, 2 visual worlds + the inherited SC14 frame).
// Frame 0 = SC14's last frame (canonical map at the western border). A German advance arrow sweeps through
// Belgium toward Paris; the camera follows it down into world 1.
// World 1: bg_western_front_wide.png — the Marne battlefield with the Germany and France rigs (inside the camera layer).
// World 2: scene_p4_04_marne_stalemate.png — sign windows only (no Adrian helmet, Stahlhelm or trench in any window).
// Exit (handoff to SC16): the sign's X and dashed front line at screen centre, no text.

const clamp = {
	extrapolateLeft: 'clamp',
	extrapolateRight: 'clamp',
} as const;

const asset = (name: string) => staticFile(`assets/${name}`);

const GOLD = '#c9a568';
const INK = '#0a1218';

// Both plates are 1672×941.
const SRC_W = 1672;
const SRC_H = 941;

type Win = {x: number; y: number; w: number};
type P = readonly [number, number];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpWin = (a: Win, b: Win, t: number): Win => ({x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t)});
const pushWin = (w: Win, k: number, ax = 0.5, ay = 0.5): Win => {
	const h = (w.w * 9) / 16;
	const nw = w.w / k;
	const nh = (nw * 9) / 16;
	return {x: w.x + (w.w - nw) * ax, y: w.y + (h - nh) * ay, w: nw};
};

const ease = Easing.inOut(Easing.cubic);
const prog = (frame: number, a: number, b: number, easing = ease) => interpolate(frame, [a, b], [0, 1], {...clamp, easing});

// ======================================================================
// Text (SC08–SC14 card typography; top-centre headline) and tags
// ======================================================================
const Card: React.FC<{readonly text: string; readonly opacity: number}> = ({text, opacity}) =>
	opacity <= 0.001 ? null : (
		<div
			style={{
				position: 'absolute',
				top: 46,
				left: 0,
				right: 0,
				display: 'flex',
				justifyContent: 'center',
				opacity,
				translate: `0 ${(1 - opacity) * -30}px`,
			}}
		>
			<div
				style={{
					padding: '16px 34px',
					backgroundColor: 'rgba(13, 21, 28, 0.8)',
					borderBottom: `6px solid ${GOLD}`,
					color: '#f5eddd',
					fontFamily: 'Georgia, serif',
					fontSize: 54,
					fontWeight: 700,
					letterSpacing: 1.6,
					lineHeight: 1.12,
					textShadow: '0 3px 10px rgba(0,0,0,.45)',
					whiteSpace: 'nowrap',
				}}
			>
				{text}
			</div>
		</div>
	);

const Tag: React.FC<{readonly text: string; readonly opacity: number}> = ({text, opacity}) => (
	<div
		style={{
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
			translate: `0 ${(1 - opacity) * 10}px`,
		}}
	>
		{text}
	</div>
);

// ======================================================================
// Inherited SC14 frame: canonical map at the western border (camera map-local centre (572, 490),
// scale 2.9 × 1.015 → z0 below). The advance arrow is drawn in that exact frame's coordinates.
// ======================================================================
const Z0 = (1920 / SRC_W) * 2.9 * 1.015;
const mapToScreen = (p: P): P => [960 + (p[0] - 572) * Z0, 540 + (p[1] - 490) * Z0];

// German right wing: from Germany west through Belgium, then south into France, stopping east of Paris (the Marne).
// Paris is map-local (513, 511) (SC12); the tip (536, 506) is ~25 map px east of it.
const ADV_P0: P = [636, 462];
const ADV_C: P = [556, 450];
const ADV_P2: P = [536, 506];

const ADV_PTS: P[] = (() => {
	const pts: P[] = [];
	for (let i = 0; i <= 48; i++) {
		const t = i / 48;
		const x = (1 - t) * (1 - t) * ADV_P0[0] + 2 * (1 - t) * t * ADV_C[0] + t * t * ADV_P2[0];
		const y = (1 - t) * (1 - t) * ADV_P0[1] + 2 * (1 - t) * t * ADV_C[1] + t * t * ADV_P2[1];
		pts.push(mapToScreen([x, y]));
	}
	return pts;
})();

const ADV_LEN: number[] = (() => {
	const len = [0];
	for (let i = 1; i < ADV_PTS.length; i++) {
		len.push(len[i - 1] + Math.hypot(ADV_PTS[i][0] - ADV_PTS[i - 1][0], ADV_PTS[i][1] - ADV_PTS[i - 1][1]));
	}
	return len;
})();

const CENTRAL_ARROW = '#f6c6ae';

const pointAt = (L: number): {p: P; dir: P} => {
	for (let i = 1; i < ADV_PTS.length; i++) {
		if (ADV_LEN[i] >= L) {
			const t = (L - ADV_LEN[i - 1]) / (ADV_LEN[i] - ADV_LEN[i - 1]);
			const a = ADV_PTS[i - 1];
			const b = ADV_PTS[i];
			const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
			return {p: [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], dir: [(b[0] - a[0]) / d, (b[1] - a[1]) / d]};
		}
	}
	const n = ADV_PTS.length;
	const a = ADV_PTS[n - 2];
	const b = ADV_PTS[n - 1];
	const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
	return {p: b, dir: [(b[0] - a[0]) / d, (b[1] - a[1]) / d]};
};

const AdvanceArrow: React.FC<{readonly t: number}> = ({t}) => {
	if (t <= 0.001) {
		return null;
	}
	const total = ADV_LEN[ADV_LEN.length - 1];
	const L = total * t;
	const W = 6 * Z0;
	const hl = 9.5 * 1.25 * Z0;
	const hw = 9.5 * 0.8 * Z0;
	const tip = pointAt(L);
	const shaftL = Math.max(0, L - hl);
	const shaftPts = ADV_PTS.filter((_, i) => ADV_LEN[i] < shaftL);
	const end = pointAt(shaftL).p;
	const d = shaftPts.length > 0 ? `M ${shaftPts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L ')} L ${end[0].toFixed(1)} ${end[1].toFixed(1)}` : null;
	const [ux, uy] = tip.dir;
	const base: P = [tip.p[0] - ux * hl, tip.p[1] - uy * hl];
	const l: P = [base[0] - uy * hw, base[1] + ux * hw];
	const r: P = [base[0] + uy * hw, base[1] - ux * hw];
	return (
		<svg width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
			{d ? (
				<>
					<path d={d} fill="none" stroke={INK} strokeWidth={W + 3.2 * Z0} strokeLinecap="butt" strokeLinejoin="round" />
					<path d={d} fill="none" stroke={CENTRAL_ARROW} strokeWidth={W} strokeLinecap="butt" strokeLinejoin="round" />
				</>
			) : null}
			<path
				d={`M ${tip.p[0]} ${tip.p[1]} L ${l[0]} ${l[1]} L ${r[0]} ${r[1]} Z`}
				fill={CENTRAL_ARROW}
				stroke={INK}
				strokeWidth={1.6 * Z0}
				strokeLinejoin="round"
			/>
		</svg>
	);
};

// ======================================================================
// World 1 — bg_western_front_wide (source px). Camera windows; actors live inside the camera layer.
// ======================================================================
const GROUND_Y = 726; // feet line (mid-ground mud, above the foreground wire band y ≥ 820)

const WA0: Win = {x: 340, y: 123, w: 1332}; // landing (slightly wider), pushes in to WA
const WA: Win = {x: 420, y: 150, w: 1252}; // Germany's march (village, right field)
const WA1: Win = {x: 412, y: 150, w: 1252};
const WB: Win = {x: 330, y: 160, w: 1280}; // gun + field: France at left, Germany at right (camouflage net x ≤ 300 stays out)

const plateWin = (frame: number): Win => {
	if (frame < 140) {
		return lerpWin(WA0, WA, prog(frame, 76, 140, Easing.out(Easing.cubic)));
	}
	if (frame < 210) {
		return lerpWin(WA, WA1, prog(frame, 140, 210, Easing.linear));
	}
	return lerpWin(WA1, WB, prog(frame, 210, 420, Easing.out(Easing.cubic)));
};

// Actor sizes (canvas heights in source px; at the WB scale 1.5 the figures are ~615 / ~600 frame px tall,
// the SC11 Germany : France ratio).
const DE_H = 427;
const FR_H = 417;

// Last opaque alpha row of each body (feet), from the rig PNGs; used to put every pose's soles on GROUND_Y.
const FOOT_ROW: Record<string, Record<string, number>> = {
	'germany-officer': {step_01: 1377, step_02: 1370, angry: 1363},
	'france-officer': {step_01: 1501, step_02: 1485, react: 1499, point: 1467, arms_crossed: 1457},
};
const CANVAS: Record<string, [number, number]> = {
	'germany-officer': [1122, 1402],
	'france-officer': [1024, 1536],
};

/** Grounded actor in source px: soles on GROUND_Y, contact shadow, tag above the head (counter-scaled to screen size). */
const Actor: React.FC<{
	readonly rig: string;
	readonly pose: string;
	readonly expression: string;
	readonly height: number;
	readonly cx: number;
	readonly flip: boolean;
	readonly headTilt: number;
	readonly camScale: number;
	readonly tag: string;
	readonly tagOpacity: number;
	readonly hideText: boolean;
}> = ({rig, pose, expression, height, cx, flip, headTilt, camScale, tag, tagOpacity, hideText}) => {
	const [cw, ch] = CANVAS[rig];
	const k = height / ch;
	const width = cw * k;
	const foot = FOOT_ROW[rig][pose] * k;
	const top = GROUND_Y - foot;
	const shadowH = 16;
	return (
		<div style={{position: 'absolute', left: cx - width / 2, top, width, height}}>
			<div
				style={{
					position: 'absolute',
					left: '27%',
					width: '46%',
					top: foot - shadowH * 0.55,
					height: shadowH,
					borderRadius: '50%',
					background: 'radial-gradient(ellipse, rgba(10,6,2,.55) 0%, rgba(10,6,2,.25) 50%, transparent 74%)',
				}}
			/>
			<LayeredCharacter rig={rig} pose={pose} expression={expression} height={height} headTilt={headTilt} flip={flip} />
			{hideText || tagOpacity <= 0.001 ? null : (
				<div
					style={{
						position: 'absolute',
						left: width / 2,
						top: height * 0.015,
						scale: 1 / camScale,
						transformOrigin: '0 100%',
						translate: '-50% -100%',
					}}
				>
					<div style={{translate: '0 -12px'}}>
						<Tag text={tag} opacity={tagOpacity} />
					</div>
				</div>
			)}
		</div>
	);
};

// ---------- Inked, cel-shaded FX (no blur: same ink/cel language as the plate) ----------
type Circ = {x: number; y: number; r: number};

/** Inked cloud: union outline in ink, a dark cel band (lower right) and a light top (shifted, shrunken circles). */
const InkCloud: React.FC<{
	readonly circles: Circ[];
	readonly light: string;
	readonly dark: string;
	readonly opacity: number;
	readonly ink: number;
}> = ({circles, light, dark, opacity, ink}) =>
	opacity <= 0.001 ? null : (
		<g opacity={opacity}>
			{circles.map((c, i) => (
				<circle key={`o${i}`} cx={c.x} cy={c.y} r={c.r + ink} fill={INK} />
			))}
			{circles.map((c, i) => (
				<circle key={`d${i}`} cx={c.x} cy={c.y} r={c.r} fill={dark} />
			))}
			{circles.map((c, i) => (
				<circle key={`l${i}`} cx={c.x - c.r * 0.14} cy={c.y - c.r * 0.16} r={c.r * 0.8} fill={light} />
			))}
		</g>
	);

const starPath = (cx: number, cy: number, rOut: number, rIn: number, n: number, rot: number, stretch: number) => {
	const pts: string[] = [];
	for (let i = 0; i < n * 2; i++) {
		const a = rot + (Math.PI * i) / n;
		const r = i % 2 === 0 ? rOut : rIn;
		// stretch along the rotation axis
		const lx = Math.cos(a - rot) * r * stretch;
		const ly = Math.sin(a - rot) * r;
		pts.push(`${(cx + lx * Math.cos(rot) - ly * Math.sin(rot)).toFixed(1)},${(cy + lx * Math.sin(rot) + ly * Math.cos(rot)).toFixed(1)}`);
	}
	return `M ${pts.join(' L ')} Z`;
};

// Field-gun muzzle (source px) and barrel direction (up-right).
const MUZZLE: P = [556, 320];
const BARREL_ANGLE = Math.atan2(-48, 102);

const MuzzleFlash: React.FC<{readonly f: number}> = ({f}) => {
	if (f < 0 || f > 40) {
		return null;
	}
	const ux = Math.cos(BARREL_ANGLE);
	const uy = Math.sin(BARREL_ANGLE);
	const flash = f < 6 ? interpolate(f, [0, 2, 6], [0.7, 1.15, 0.8]) : 0;
	const cx = MUZZLE[0] + ux * 30;
	const cy = MUZZLE[1] + uy * 30;
	// muzzle smoke: drifts forward/up, grows, fades
	const g = interpolate(f, [2, 40], [0, 1], clamp);
	const sOp = f < 2 ? 0 : interpolate(f, [2, 6, 26, 40], [0, 0.95, 0.85, 0], clamp);
	const sx = MUZZLE[0] + ux * (24 + 10 * g);
	const sy = MUZZLE[1] + uy * (24 + 10 * g) - 12 * g;
	const sr = 14 + 12 * g;
	return (
		<g>
			<InkCloud
				circles={[
					{x: sx, y: sy, r: sr},
					{x: sx + sr * 0.9, y: sy - sr * 0.25, r: sr * 0.78},
					{x: sx - sr * 0.75, y: sy + sr * 0.2, r: sr * 0.7},
					{x: sx + sr * 0.15, y: sy - sr * 0.75, r: sr * 0.66},
				]}
				light="#e2dccd"
				dark="#a39a8a"
				opacity={sOp}
				ink={2.4}
			/>
			{flash > 0 ? (
				<g>
					<path d={starPath(cx, cy, 34 * flash, 13 * flash, 7, BARREL_ANGLE, 1.6)} fill="#f39a2b" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
					<path d={starPath(cx - ux * 6, cy - uy * 6, 18 * flash, 8 * flash, 6, BARREL_ANGLE + 0.25, 1.5)} fill="#fff0a6" />
				</g>
			) : null}
		</g>
	);
};

const CLODS = [
	{vx: -2.4, vy: -8.6, s: 7},
	{vx: -1.1, vy: -10.4, s: 6},
	{vx: 0.4, vy: -11.2, s: 8},
	{vx: 1.7, vy: -9.6, s: 6},
	{vx: 2.9, vy: -7.8, s: 7},
	{vx: -3.4, vy: -6.2, s: 5},
	{vx: 3.8, vy: -5.6, s: 5},
];

/** Shell burst on the ground (source px, distance-scaled by `k`): inked flash, earth clods, inked earth/smoke cloud. */
const Burst: React.FC<{readonly f: number; readonly x: number; readonly y: number; readonly k: number}> = ({f, x, y, k}) => {
	if (f < 0 || f > 70) {
		return null;
	}
	const flash = f < 6 ? interpolate(f, [0, 2, 6], [0.6, 1.1, 0.7]) : 0;
	const g = interpolate(f, [0, 60], [0, 1], {...clamp, easing: Easing.out(Easing.quad)});
	const op = interpolate(f, [0, 3, 44, 70], [0, 1, 0.9, 0], clamp);
	const base = 22 * k;
	const r = base * (0.7 + 0.6 * g);
	const rise = 46 * k * g;
	const cloud: Circ[] = [
		{x, y: y - r * 0.6 - rise * 0.4, r},
		{x: x - r * 0.95, y: y - r * 0.35 - rise * 0.25, r: r * 0.75},
		{x: x + r * 0.95, y: y - r * 0.4 - rise * 0.3, r: r * 0.8},
		{x: x - r * 0.25, y: y - r * 1.35 - rise * 0.7, r: r * 0.78},
		{x: x + r * 0.45, y: y - r * 1.9 - rise, r: r * 0.6},
	];
	return (
		<g>
			<InkCloud circles={cloud} light="#9c8a72" dark="#5f5141" opacity={op} ink={2.2} />
			{f < 24
				? CLODS.map((c, i) => {
						const t = f;
						const cxp = x + c.vx * t * k;
						const cyp = y - 6 * k + (c.vy * t + 0.42 * t * t) * k;
						if (cyp > y + 4) {
							return null;
						}
						const s = c.s * k;
						return (
							<path
								// eslint-disable-next-line react/no-array-index-key
								key={i}
								d={`M ${cxp - s} ${cyp} L ${cxp - s * 0.2} ${cyp - s * 0.9} L ${cxp + s} ${cyp - s * 0.2} L ${cxp + s * 0.3} ${cyp + s * 0.8} Z`}
								fill="#4a3a2a"
								stroke={INK}
								strokeWidth={1.6}
								strokeLinejoin="round"
							/>
						);
					})
				: null}
			{flash > 0 ? (
				<g>
					<path d={starPath(x, y - 20 * k, 42 * k * flash, 18 * k * flash, 8, -Math.PI / 2, 1.35)} fill="#f08a26" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
					<path d={starPath(x, y - 18 * k, 22 * k * flash, 10 * k * flash, 7, -Math.PI / 2 + 0.2, 1.3)} fill="#ffe89a" />
				</g>
			) : null}
		</g>
	);
};

// Salvos: muzzle flash frames and burst points (mid-ground, clear of both actors).
const SALVOS = [
	{fire: 450, land: 462, x: 1440, y: 498, k: 0.9},
	{fire: 540, land: 552, x: 1300, y: 452, k: 0.75},
];

// Germany's stride: hard-cut step swaps, interval widening as the advance slows (8 → 26 frames).
const DE_T0 = 88;
const DE_SWAPS: number[] = (() => {
	const out: number[] = [];
	let f = DE_T0;
	while (f < 400) {
		out.push(f);
		const iv = f < 210 ? 8 : f < 280 ? 11 : f < 350 ? 16 : 24;
		f += iv;
	}
	return out;
})();
const stepAt = (frame: number, swaps: number[]) => {
	let n = 0;
	for (const s of swaps) {
		if (s <= frame) {
			n++;
		}
	}
	return n % 2 === 1 ? 'step_01' : 'step_02';
};

// Germany x (source px): constant march from just off the right edge (88–170), then an ease-out to a stop at 400
// whose initial speed equals the march speed (power p = v·T / D), so the slowdown is continuous.
const DE_X0 = 1780;
const DE_V = 4;
const DE_STOP_X = 1064;
const deX = (frame: number): number => {
	const at170 = DE_X0 - DE_V * (170 - DE_T0);
	if (frame <= 170) {
		return DE_X0 - DE_V * Math.max(0, frame - DE_T0);
	}
	const D = at170 - DE_STOP_X;
	const T = 230;
	const pw = (DE_V * T) / D;
	const u = Math.min(1, (frame - 170) / T);
	return at170 - D * (1 - (1 - u) ** pw);
};
const DE_STOP = deX(400);
const DE_BACK = 1200;

// ======================================================================
// World 2 — scene_p4_04 sign windows (source px; from reports/SC15_asset_pick.md)
// ======================================================================
const S2R: Win = {x: 740, y: 60, w: 600};
const S2C: Win = {x: 545, y: 71, w: 600};
const S1: Win = {x: 430, y: 0, w: 800};
const S3: Win = {x: 560, y: 50, w: 640};

const signWin = (frame: number): Win => {
	if (frame < 900) {
		return lerpWin(S2R, S2C, prog(frame, 822, 900, Easing.out(Easing.cubic)));
	}
	if (frame < 980) {
		return lerpWin(S2C, S1, prog(frame, 930, 980));
	}
	if (frame < 1140) {
		return lerpWin(S1, S3, prog(frame, 1010, 1140));
	}
	return pushWin(S3, interpolate(frame, [1140, 1169], [1, 1.008], clamp));
};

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

// ======================================================================
// Scene
// ======================================================================
export const SC15: React.FC = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const props = getInputProps();
	const hideText = props.sc15HideText === true;

	// ---------- Beat 1a: SC14's map → the German advance → down into the battlefield ----------
	// push from identity (frame 0 = SC14) toward northern France (730, 650) east of Paris: s 1 → 5, the focus
	// point moves to screen centre, so the last map frames are a soft France-blue field (no Germany at the edges).
	const mapU = interpolate(frame, [0, 88], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
	const mapUF = interpolate(frame, [0, 88], [0, 1], {...clamp, easing: Easing.in(Easing.quad)});
	const mapS = lerp(1, 5, mapU);
	const mapF: P = [lerp(960, 730, mapUF), lerp(540, 650, mapUF)];
	const mapBlur = interpolate(frame, [52, 88], [0, 24], clamp);
	const arrowT = interpolate(frame, [12, 46], [0, 1], {...clamp, easing: Easing.out(Easing.quad)});
	const plateIn = interpolate(frame, [76, 88], [0, 1], clamp);

	// ---------- World 1 camera + jolts ----------
	const win = plateWin(frame);
	const camScale = 1920 / win.w;
	let jolt = 0;
	for (const s of SALVOS) {
		if (frame >= s.fire && frame < s.fire + 8) {
			jolt = interpolate(frame, [s.fire, s.fire + 8], [4, 0], clamp) * Math.sin((frame - s.fire) * 2.4);
		}
	}

	// haze drift (subtle, low opacity; keeps the mid-ground wire belts secondary)
	const hazeSlow = frame >= 740 ? 0.5 : 1;
	const hazeX = (frame < 740 ? frame : 740 + (frame - 740) * hazeSlow) * -0.35;

	// ---------- Germany ----------
	let dePose: string;
	let deExpr: string;
	let deFlip = true;
	let deCx: number;
	let deTilt = 0;
	if (frame < 400) {
		dePose = stepAt(frame, DE_SWAPS);
		deExpr = frame >= 130 && frame < 182 ? talkFlap(frame, 'sc15-de', 'talking', 'stern') : 'stern';
		deCx = deX(frame);
	} else if (frame < 470) {
		dePose = 'step_01';
		deExpr = 'stern';
		deCx = DE_STOP;
	} else if (frame < 640) {
		dePose = 'angry';
		deExpr = 'shouting';
		deCx = DE_STOP;
		const j1 = spring({frame: frame - 470, fps, config: {damping: 8, stiffness: 200}});
		const j2 = frame >= 552 ? spring({frame: frame - 552, fps, config: {damping: 8, stiffness: 200}}) : 1;
		deTilt = -3 * (1 - j1) - 2 * (1 - j2);
	} else if (frame < 730) {
		// falls back east (screen-right): unflipped step poses
		deFlip = false;
		dePose = Math.floor((frame - 640) / 14) % 2 === 0 ? 'step_02' : 'step_01';
		deExpr = 'stern';
		deCx = lerp(DE_STOP, DE_BACK, prog(frame, 640, 724, Easing.inOut(Easing.quad)));
	} else {
		dePose = 'angry';
		deExpr = 'stern';
		deCx = DE_BACK;
		const j = spring({frame: frame - 730, fps, config: {damping: 9, stiffness: 180}});
		deTilt = -2 * (1 - j);
	}

	// ---------- France ----------
	const FR_X = 700;
	const frOn = frame >= 296;
	const frCx = lerp(110, FR_X, prog(frame, 296, 362, Easing.out(Easing.quad)));
	let frPose: string;
	let frExpr: string;
	let frTilt = 0;
	if (frame < 362) {
		frPose = Math.floor((frame - 296) / 7) % 2 === 0 ? 'step_01' : 'step_02';
		frExpr = 'stern';
	} else if (frame < 430) {
		frPose = 'react';
		frExpr = 'surprised';
		frTilt = 3 * (1 - spring({frame: frame - 362, fps, config: {damping: 9, stiffness: 180}}));
	} else if (frame < 740) {
		frPose = 'point';
		frExpr = 'stern';
		frTilt = -3 * (1 - spring({frame: frame - 430, fps, config: {damping: 9, stiffness: 180}}));
	} else {
		frPose = 'arms_crossed';
		frExpr = 'stern';
	}

	// ---------- Text ----------
	const card = interpolate(frame, [190, 206, 280, 296], [0, 1, 1, 0], clamp);
	const tagsOut = interpolate(frame, [790, 806], [1, 0], clamp);
	const tagDe = interpolate(frame, [180, 190], [0, 1], clamp) * tagsOut;
	const tagFr = interpolate(frame, [372, 382], [0, 1], clamp) * tagsOut;

	// ---------- Whip west to the sign (both layers slide right) ----------
	const whip = interpolate(frame, [810, 822], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
	const whipBlur = frame >= 810 && frame < 822 ? 24 * Math.sin(Math.PI * whip) : 0;
	const sWin = signWin(frame);
	const stopJolt = frame >= 900 && frame < 906 ? interpolate(frame, [900, 906], [5, 0], clamp) * Math.sin((frame - 900) * 2.6) : 0;

	return (
		<AbsoluteFill style={{backgroundColor: '#0d1419', overflow: 'hidden'}}>
			{/* ================= Frame 0 = SC14's last frame; the advance arrow; push down to the Marne ================= */}
			{frame < 88 ? (
				<AbsoluteFill>
					<AbsoluteFill
						style={{
							transformOrigin: '0 0',
							transform: `translate(${960 - mapS * mapF[0]}px, ${540 - mapS * mapF[1]}px) scale(${mapS})`,
							filter: mapBlur > 0.3 ? `blur(${mapBlur}px)` : undefined,
						}}
					>
						<Img
							src={staticFile('qa/SC15/continuity/SC14_final_last_frame.png')}
							style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}
						/>
						<AdvanceArrow t={arrowT} />
					</AbsoluteFill>
				</AbsoluteFill>
			) : null}

			{/* ================= World 2 — the Marne sign (beats 5–6) ================= */}
			{frame >= 810 ? (
				<AbsoluteFill
					style={{
						translate: frame < 822 ? `${(whip - 1) * 1920}px 0` : undefined,
						filter: whipBlur > 0.5 ? `blur(${whipBlur}px)` : undefined,
					}}
				>
					<KeyShot src="scene_p4_04_marne_stalemate.png" win={sWin} dx={stopJolt} dy={stopJolt * 0.4} />
					<div style={{position: 'absolute', inset: 0, boxShadow: 'inset 0 0 200px rgba(0,0,0,.35)'}} />
				</AbsoluteFill>
			) : null}

			{/* ================= World 1 — the Marne battlefield (beats 1–4) ================= */}
			{frame >= 76 && frame < 822 ? (
				<AbsoluteFill
					style={{
						opacity: plateIn,
						translate: frame >= 810 ? `${whip * 1920}px 0` : undefined,
						filter: whipBlur > 0.5 ? `blur(${whipBlur}px)` : undefined,
					}}
				>
					<KeyShot src="bg_western_front_wide.png" win={win} dx={jolt} dy={jolt * 0.5}>
						{/* low haze band over the mid-ground wire belts (soft tint, no shapes) */}
						<div
							style={{
								position: 'absolute',
								left: 0,
								top: 400,
								width: SRC_W,
								height: 230,
								background: 'linear-gradient(180deg, rgba(214,204,182,0) 0%, rgba(214,204,182,.30) 38%, rgba(206,194,170,.26) 70%, rgba(206,194,170,0) 100%)',
							}}
						/>
						<div
							style={{
								position: 'absolute',
								left: 0,
								top: 420,
								width: SRC_W,
								height: 190,
								opacity: 0.5,
								backgroundImage:
									'linear-gradient(90deg, rgba(220,210,190,0) 0%, rgba(220,210,190,.22) 18%, rgba(220,210,190,0) 36%, rgba(220,210,190,.18) 58%, rgba(220,210,190,0) 76%, rgba(220,210,190,.2) 92%, rgba(220,210,190,0) 100%)',
								backgroundSize: `${SRC_W}px 100%`,
								backgroundPositionX: `${hazeX}px`,
								maskImage: 'linear-gradient(180deg, transparent, #000 35%, #000 65%, transparent)',
								WebkitMaskImage: 'linear-gradient(180deg, transparent, #000 35%, #000 65%, transparent)',
							}}
						/>
						{/* shell bursts (behind the actors) and the muzzle flash */}
						<svg width={SRC_W} height={SRC_H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
							{SALVOS.map((s) => (
								<Burst key={s.land} f={frame - s.land} x={s.x} y={s.y} k={s.k} />
							))}
							{SALVOS.map((s) => (
								<MuzzleFlash key={s.fire} f={frame - s.fire} />
							))}
						</svg>
						{frOn ? (
							<Actor
								rig="france-officer"
								pose={frPose}
								expression={frExpr}
								height={FR_H}
								cx={frCx}
								flip={false}
								headTilt={frTilt}
								camScale={camScale}
								tag="FRANCE"
								tagOpacity={tagFr}
								hideText={hideText}
							/>
						) : null}
						{frame >= DE_T0 ? (
							<Actor
								rig="germany-officer"
								pose={dePose}
								expression={deExpr}
								height={DE_H}
								cx={deCx}
								flip={deFlip}
								headTilt={deTilt}
								camScale={camScale}
								tag="GERMANY"
								tagOpacity={tagDe}
								hideText={hideText}
							/>
						) : null}
					</KeyShot>
					<div style={{position: 'absolute', inset: 0, boxShadow: 'inset 0 0 220px rgba(0,0,0,.38)', pointerEvents: 'none'}} />
					{hideText ? null : <Card text="HOME BY CHRISTMAS?" opacity={card} />}
				</AbsoluteFill>
			) : null}
		</AbsoluteFill>
	);
};
