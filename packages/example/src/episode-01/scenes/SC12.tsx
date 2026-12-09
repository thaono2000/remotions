import React from 'react';
import {AbsoluteFill, Easing, getInputProps, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';

// SC12 — The Schlieffen Plan (playbook V4 scene SC14; episode numbering = playbook − 2).
// Blueprint: reports/SC12_composition_blueprint.md (1110 frames, 2 visual worlds + inherited SC11 frame).
// World 1: scene_p3_06_schlieffen_map_action.png (painted, no overlays).
// World 2: canonical bg_euro_map_new.png + exact sc03-country-masks inside one MapCamera/MapWorld.

const clamp = {
	extrapolateLeft: 'clamp',
	extrapolateRight: 'clamp',
} as const;

const asset = (name: string) => staticFile(`assets/${name}`);

const GOLD = '#c9a568';
const RED = '#b3261e';
const INK = '#2a0c08';

// Key scene and canonical map are both 1672×941.
const SRC_W = 1672;
const SRC_H = 941;

// ======================================================================
// Key-scene windows (source px of scene_p3_06)
// ======================================================================
type Win = {x: number; y: number; w: number};

const winAt = (cx: number, cy: number, w: number): Win => ({x: cx - w / 2, y: cy - (w * 9) / 32, w});

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpWin = (a: Win, b: Win, t: number): Win => ({x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t)});

// Tight on the grey Germany + troop figures (matches SC11's dark Germany in the centre of the wall map).
const P6_GERMANY: Win = winAt(1130, 440, 720);
// Medium: presenter, his pointing hand, the route start, Belgium/Paris and the four book spines.
// x ≥ 455 keeps the British (top hat), French and Belgian onlookers out of frame (no Britain reaction: SC13).
const P6_MED: Win = {x: 455, y: 0, w: 1217};
// Push target: the painted BELGIUM region, which dissolves into the canonical Belgium.
const P6_BELGIUM: Win = winAt(760, 415, 600);

const KeyShot: React.FC<{readonly src: string; readonly win: Win}> = ({src, win}) => {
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
					transform: `translate(${-win.x * s}px, ${-win.y * s}px) scale(${s})`,
				}}
			/>
		</AbsoluteFill>
	);
};

// ======================================================================
// Text (SC08/SC11 card typography, top-left)
// ======================================================================
const Card: React.FC<{readonly kicker: string | null; readonly text: string | null; readonly opacity: number}> = ({
	kicker,
	text,
	opacity,
}) =>
	opacity <= 0.001 ? null : (
		<div
			style={{
				position: 'absolute',
				left: 56,
				top: 48,
				padding: text === null ? '12px 22px' : '14px 26px 16px',
				backgroundColor: 'rgba(13, 21, 28, 0.78)',
				borderLeft: `7px solid ${GOLD}`,
				color: '#f5eddd',
				opacity,
				translate: `${(1 - opacity) * -40}px 0`,
			}}
		>
			{kicker === null ? null : (
				<div
					style={{
						fontFamily: 'Arial, sans-serif',
						fontSize: 24,
						fontWeight: 800,
						letterSpacing: 3,
						color: GOLD,
						marginBottom: text === null ? 0 : 6,
					}}
				>
					{kicker}
				</div>
			)}
			{text === null ? null : (
				<div
					style={{
						fontFamily: 'Georgia, serif',
						fontSize: 54,
						fontWeight: 700,
						letterSpacing: 1.2,
						lineHeight: 1.12,
						textShadow: '0 3px 10px rgba(0,0,0,.45)',
					}}
				>
					{text}
				</div>
			)}
		</div>
	);

// ======================================================================
// Map system: MapCamera (only transformed node) → MapWorld (map-local px)
// ======================================================================
const COVER = 1920 / SRC_W; // 1.1483: map covers the 1920×1080 frame at camera scale 1

type Cam = {cx: number; cy: number; s: number};

const CAM_BELGIUM_IN: Cam = {cx: 551, cy: 470, s: 5.2};
const CAM_WEST: Cam = {cx: 580, cy: 484, s: 3.2};
const CAM_FRANCE: Cam = {cx: 560, cy: 508, s: 2.8};
const CAM_TWO_FRONT: Cam = {cx: 745, cy: 455, s: 1.95};
const CAM_BELGIUM: Cam = {cx: 558, cy: 476, s: 4.0};

const lerpCam = (a: Cam, b: Cam, t: number): Cam => ({
	cx: lerp(a.cx, b.cx, t),
	cy: lerp(a.cy, b.cy, t),
	// geometric interpolation keeps the zoom speed perceptually even
	s: Math.exp(lerp(Math.log(a.s), Math.log(b.s), t)),
});

const ease = Easing.inOut(Easing.cubic);
const prog = (frame: number, a: number, b: number) => interpolate(frame, [a, b], [0, 1], {...clamp, easing: ease});
const drift = (c: Cam, k: number): Cam => ({...c, s: c.s * k});

const camAt = (frame: number): Cam => {
	if (frame < 245) {
		return drift(CAM_BELGIUM_IN, interpolate(frame, [212, 245], [1, 1.04], clamp));
	}
	if (frame < 300) {
		return lerpCam(drift(CAM_BELGIUM_IN, 1.04), CAM_WEST, prog(frame, 245, 300));
	}
	if (frame < 450) {
		return drift(CAM_WEST, interpolate(frame, [300, 450], [1, 1.03], clamp));
	}
	if (frame < 610) {
		const c = lerpCam(drift(CAM_WEST, 1.03), CAM_FRANCE, prog(frame, 450, 515));
		return drift(c, interpolate(frame, [515, 610], [1, 1.02], clamp));
	}
	if (frame < 800) {
		const c = lerpCam(drift(CAM_FRANCE, 1.02), CAM_TWO_FRONT, prog(frame, 610, 690));
		return drift(c, interpolate(frame, [690, 800], [1, 1.025], clamp));
	}
	const c = lerpCam(drift(CAM_TWO_FRONT, 1.025), CAM_BELGIUM, prog(frame, 800, 855));
	return drift(c, interpolate(frame, [855, 1110], [1, 1.06], clamp));
};

// --- exact masks (alpha stencils over the base map, same transform as the map) ---
const maskStyle = (name: string): React.CSSProperties => {
	const url = `url(${asset(`sc03-country-masks/${name}.png`)})`;
	return {
		position: 'absolute',
		left: 0,
		top: 0,
		width: SRC_W,
		height: SRC_H,
		WebkitMaskImage: url,
		maskImage: url,
		WebkitMaskSize: '100% 100%',
		maskSize: '100% 100%',
		WebkitMaskRepeat: 'no-repeat',
		maskRepeat: 'no-repeat',
	};
};

/** A lit country: the base map's own pixels, cut by the exact mask, drawn above the dim layer, plus a tint. */
const LitCountry: React.FC<{readonly mask: string; readonly lit: number; readonly tint: string; readonly tintOpacity: number}> = ({
	mask,
	lit,
	tint,
	tintOpacity,
}) =>
	lit <= 0.001 && tintOpacity <= 0.001 ? null : (
		<div style={maskStyle(mask)}>
			<Img
				src={asset('bg_euro_map_new.png')}
				style={{position: 'absolute', inset: 0, width: SRC_W, height: SRC_H, opacity: lit}}
			/>
			<div style={{position: 'absolute', inset: 0, backgroundColor: tint, opacity: tintOpacity}} />
		</div>
	);

// --- map-local geometry (verified on the map pixels: qa/SC12/prep/west_grid.png, east_grid.png) ---
type P = readonly [number, number];

// Route of the German right wing: western Germany → crosses the German–Belgian border at y 477
// (Dutch Limburg ends at y ≈ 467, Luxembourg starts at y ≈ 485) → through Belgium south of Brussels → toward Paris.
const ROUTE: readonly P[] = [
	[644, 476],
	[612, 476],
	[583, 477],
	[566, 476],
	[550, 481],
	[537, 489],
	[527, 498],
];
// Later, by rail: from the western front, past Berlin, to the Russian frontier (border at x ≈ 803).
const RAIL: readonly P[] = [
	[628, 462],
	[662, 440],
	[700, 428],
	[748, 428],
	[788, 435],
];
const PARIS: P = [513, 511];
const BORDER_X = 583;

/** Catmull-Rom sampled polyline with cumulative length. */
const sample = (pts: readonly P[]) => {
	const out: P[] = [];
	for (let i = 0; i < pts.length - 1; i++) {
		const p0 = pts[Math.max(0, i - 1)];
		const p1 = pts[i];
		const p2 = pts[i + 1];
		const p3 = pts[Math.min(pts.length - 1, i + 2)];
		for (let k = 0; k < 24; k++) {
			const t = k / 24;
			const t2 = t * t;
			const t3 = t2 * t;
			const f = (a: number, b: number, c: number, d: number) =>
				0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
			out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
		}
	}
	out.push(pts[pts.length - 1]);
	const len = [0];
	for (let i = 1; i < out.length; i++) {
		len.push(len[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
	}
	return {pts: out, len, total: len[len.length - 1]};
};

const ROUTE_S = sample(ROUTE);
const RAIL_S = sample(RAIL);

/** The polyline up to arc length `l`, as an SVG path, plus the end point and direction. */
const partial = (s: ReturnType<typeof sample>, l: number) => {
	const L = Math.max(0.01, Math.min(l, s.total));
	const pts: P[] = [s.pts[0]];
	let i = 1;
	while (i < s.pts.length && s.len[i] <= L) {
		pts.push(s.pts[i]);
		i++;
	}
	if (i < s.pts.length) {
		const a = s.pts[i - 1];
		const b = s.pts[i];
		const t = (L - s.len[i - 1]) / (s.len[i] - s.len[i - 1]);
		pts.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]);
	}
	const end = pts[pts.length - 1];
	const prev = pts[Math.max(0, pts.length - 3)];
	const ang = Math.atan2(end[1] - prev[1], end[0] - prev[0]);
	const d = pts.map((p, k) => `${k === 0 ? 'M' : 'L'} ${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' ');
	return {d, end, ang};
};

/** Arc length at which the route reaches map x (the route runs right → left). */
const routeLenAtX = (x: number) => {
	for (let i = 1; i < ROUTE_S.pts.length; i++) {
		if (ROUTE_S.pts[i][0] <= x) {
			const a = ROUTE_S.pts[i - 1];
			const b = ROUTE_S.pts[i];
			const t = (a[0] - x) / (a[0] - b[0]);
			return lerp(ROUTE_S.len[i - 1], ROUTE_S.len[i], t);
		}
	}
	return ROUTE_S.total;
};

const Arrow: React.FC<{
	readonly s: ReturnType<typeof sample>;
	readonly length: number;
	readonly width: number;
	readonly dash: string | undefined;
	readonly head: number;
	readonly opacity: number;
}> = ({s, length, width, dash, head, opacity}) => {
	if (length <= 0.5 || opacity <= 0.001) {
		return null;
	}
	const {d, end, ang} = partial(s, length);
	const hl = head * 1.25;
	const hw = head * 0.8;
	const c = Math.cos(ang);
	const n = Math.sin(ang);
	const tip: P = [end[0] + c * hl, end[1] + n * hl];
	const l: P = [end[0] - n * hw, end[1] + c * hw];
	const r: P = [end[0] + n * hw, end[1] - c * hw];
	const tri = `M ${tip[0]} ${tip[1]} L ${l[0]} ${l[1]} L ${r[0]} ${r[1]} Z`;
	return (
		<g opacity={opacity}>
			<path d={d} fill="none" stroke={INK} strokeWidth={width + 2.4} strokeDasharray={dash} strokeLinecap="butt" strokeLinejoin="round" />
			<path d={d} fill="none" stroke={RED} strokeWidth={width} strokeDasharray={dash} strokeLinecap="butt" strokeLinejoin="round" />
			{head > 0 ? <path d={tri} fill={RED} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" /> : null}
		</g>
	);
};

/** Label anchored at a map-local point, counter-scaled to a constant on-screen size (lives inside MapWorld). */
const MapLabel: React.FC<{
	readonly at: P;
	readonly z: number;
	readonly text: string;
	readonly opacity: number;
	readonly size: number;
	readonly fill: string;
}> = ({at, z, text, opacity, size, fill}) =>
	opacity <= 0.001 ? null : (
		<div style={{position: 'absolute', left: at[0], top: at[1], transformOrigin: '0 0', scale: 1 / z}}>
			<svg width={10} height={10} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
				<text
					x={0}
					y={0}
					textAnchor="middle"
					dominantBaseline="middle"
					fontFamily="Arial, sans-serif"
					fontWeight={800}
					fontSize={size}
					letterSpacing={3}
					fill={fill}
					stroke="#091117"
					strokeWidth={7}
					paintOrder="stroke"
					strokeLinejoin="round"
					opacity={opacity}
				>
					{text}
				</text>
			</svg>
		</div>
	);

// ======================================================================
// Scene
// ======================================================================
export const SC12: React.FC = () => {
	const frame = useCurrentFrame();
	const props = getInputProps();
	const hideText = props.sc12HideText === true;
	const hideStill = props.sc12HideStill === true;

	// ---------- Beat 1: SC11 wall map → Schlieffen war room ----------
	// SC11's last frame keeps pushing into the dark Germany at the centre of its wall map,
	// then dissolves into the grey Germany of the Schlieffen table map.
	const stillScale = interpolate(frame, [4, 30], [1, 1.28], {...clamp, easing: Easing.in(Easing.quad)});
	const stillOpacity = interpolate(frame, [14, 30], [1, 0], clamp);
	const titleCard = interpolate(frame, [128, 148, 436, 450], [0, 1, 1, 0], clamp);

	let p6Win: Win;
	if (frame < 44) {
		p6Win = lerpWin(winAt(1130, 440, 800), P6_GERMANY, interpolate(frame, [14, 44], [0, 1], {...clamp, easing: Easing.out(Easing.quad)}));
	} else if (frame < 186) {
		const pull = prog(frame, 44, 124);
		const med = lerpWin(P6_GERMANY, P6_MED, pull);
		// slow push inside the medium shot
		const k = interpolate(frame, [124, 186], [1, 1.03], clamp);
		const h = (med.w * 9) / 16;
		const nw = med.w / k;
		p6Win = {x: med.x + (med.w - nw) * 0.6, y: med.y + (h - (nw * 9) / 16) * 0.4, w: nw};
	} else {
		const from = {x: P6_MED.x + (P6_MED.w - P6_MED.w / 1.03) * 0.6, y: ((P6_MED.w * 9) / 16 - (P6_MED.w / 1.03) * (9 / 16)) * 0.4, w: P6_MED.w / 1.03};
		p6Win = lerpWin(from, P6_BELGIUM, interpolate(frame, [186, 236], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)}));
	}

	// ---------- Beat 2: canonical map, Belgium identified, then the route ----------
	const mapIn = interpolate(frame, [212, 240], [0, 1], clamp);
	const dim = interpolate(frame, [250, 280], [0, 0.6], clamp);
	const deLit = interpolate(frame, [250, 280], [0, 1], clamp);
	const deLabel = interpolate(frame, [262, 274], [0, 1], clamp);
	const frLabel = interpolate(frame, [270, 282], [0, 1], clamp);
	const beLit = interpolate(frame, [286, 304], [0, 1], clamp);
	const beLabel = interpolate(frame, [292, 304], [0, 1], clamp);
	const routeLen = interpolate(frame, [340, 412], [0, ROUTE_S.total], {...clamp, easing: Easing.inOut(Easing.quad)});

	// ---------- Beat 3: France first ----------
	const frLit = interpolate(frame, [452, 482], [0, 1], clamp);
	const franceCard = interpolate(frame, [458, 478, 604, 616], [0, 1, 1, 0], clamp);
	const ring = (start: number) => {
		const t = (frame - start) / 30;
		return t < 0 || t > 1 ? null : {r: 10 + 60 * Easing.out(Easing.quad)(t), o: 1 - t};
	};
	const rings = [ring(482), ring(530)];
	const parisDot = interpolate(frame, [412, 422], [0, 1], clamp);

	// ---------- Beat 4: then Russia ----------
	const ruLit = interpolate(frame, [672, 702], [0, 1], clamp);
	const ruLabel = interpolate(frame, [682, 694], [0, 1], clamp);
	const russiaCard = interpolate(frame, [694, 714, 796, 808], [0, 1, 1, 0], clamp);
	const railLen = interpolate(frame, [712, 766], [0, RAIL_S.total], {...clamp, easing: Easing.inOut(Easing.quad)});
	const railOpacity = interpolate(frame, [800, 830], [1, 0], clamp);

	// ---------- Beat 5: Belgium is the key ----------
	const kickerOnly = interpolate(frame, [812, 826, 950, 962], [0, 1, 1, 0], clamp);
	const planThin = interpolate(frame, [812, 840], [0, 1], clamp); // dashed plan → thin path
	const beGold = interpolate(frame, [840, 862], [0.28, 0.55], clamp);
	const bePulse = frame >= 880 && frame < 940 ? 0.18 * Math.sin(((frame - 880) / 60) * Math.PI) : 0;
	const beLabelScale = interpolate(frame, [840, 858], [1, 1.25], {...clamp, easing: Easing.out(Easing.back(1.6))});
	const labelsDim = interpolate(frame, [812, 840], [1, 0.55], clamp); // other labels step back

	// ---------- Beat 6: the route becomes real ----------
	const solidLen = interpolate(frame, [990, 1052], [0, routeLenAtX(BORDER_X - 12)], {
		...clamp,
		easing: Easing.inOut(Easing.quad),
	});
	const crossFrame = 1040;
	const joltAmp = interpolate(frame, [crossFrame, crossFrame + 8], [3, 0], clamp);
	const jolt = frame >= crossFrame && frame < crossFrame + 8 ? joltAmp * Math.sin((frame - crossFrame) * 2.4) : 0;
	const flash = interpolate(frame, [1094, 1109], [0, 0.85], {...clamp, easing: Easing.in(Easing.quad)});

	// ---------- camera ----------
	const cam = camAt(frame);
	const z = COVER * cam.s;
	const tx = 960 - cam.cx * z + jolt;
	const ty = 540 - cam.cy * z + jolt * 0.4;

	// Route draw: the dashed plan (beats 2–4) becomes a thin path (beat 5); the solid arrow overlays it (beat 6).
	const dashedOpacity = 1 - planThin;
	const thinOpacity = planThin;

	return (
		<AbsoluteFill style={{backgroundColor: '#0d1419', overflow: 'hidden'}}>
			{/* ================= World 1 — scene_p3_06 Schlieffen war room (beat 1) ================= */}
			{frame >= 12 && frame < 242 ? <KeyShot src="scene_p3_06_schlieffen_map_action.png" win={p6Win} /> : null}

			{/* ================= World 2 — canonical Europe map (beats 2–6) ================= */}
			{frame >= 212 ? (
				<AbsoluteFill style={{opacity: mapIn}}>
					<div
						style={{
							position: 'absolute',
							left: 0,
							top: 0,
							width: SRC_W,
							height: SRC_H,
							transformOrigin: '0 0',
							transform: `translate(${tx}px, ${ty}px) scale(${z})`,
						}}
					>
						<Img src={asset('bg_euro_map_new.png')} style={{position: 'absolute', inset: 0, width: SRC_W, height: SRC_H}} />
						<div style={{position: 'absolute', inset: 0, backgroundColor: '#05090d', opacity: dim}} />
						<LitCountry mask="germany" lit={deLit} tint="#fff1dc" tintOpacity={0.08 * deLit} />
						<LitCountry mask="france" lit={frLit} tint="#dce8ff" tintOpacity={0.3 * frLit} />
						<LitCountry mask="russia" lit={ruLit} tint="#eef4d8" tintOpacity={0.22 * ruLit} />
						<LitCountry mask="belgium" lit={beLit} tint="#f4d27a" tintOpacity={(beGold + bePulse) * beLit} />
						<svg
							width={SRC_W}
							height={SRC_H}
							viewBox={`0 0 ${SRC_W} ${SRC_H}`}
							style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}
						>
							{/* Paris: the target point */}
							{parisDot > 0 ? (
								<g opacity={parisDot}>
									{rings.map((r, k) =>
										r === null ? null : (
											<circle
												key={k}
												cx={PARIS[0]}
												cy={PARIS[1]}
												r={r.r / z}
												fill="none"
												stroke="#ffe7b0"
												strokeWidth={4 / z}
												opacity={r.o}
											/>
										),
									)}
									<circle cx={PARIS[0]} cy={PARIS[1]} r={7 / z} fill="#fff4dc" stroke="#091117" strokeWidth={3 / z} />
								</g>
							) : null}
							<Arrow s={RAIL_S} length={railLen} width={5.2} dash="11 6" head={8.5} opacity={railOpacity} />
							<Arrow s={ROUTE_S} length={routeLen} width={7} dash="14 8" head={9} opacity={dashedOpacity} />
							<Arrow s={ROUTE_S} length={ROUTE_S.total} width={3} dash={undefined} head={0} opacity={thinOpacity * 0.85} />
							<Arrow s={ROUTE_S} length={solidLen} width={8} dash={undefined} head={10} opacity={1} />
						</svg>
						{hideText ? null : (
							<>
								<MapLabel at={[690, 452]} z={z} text="GERMANY" opacity={deLabel * labelsDim} size={32} fill="#f1e8d5" />
								<MapLabel at={[452, 566]} z={z} text="FRANCE" opacity={frLabel * labelsDim} size={32} fill="#dfeaff" />
								<MapLabel at={[960, 360]} z={z} text="RUSSIA" opacity={ruLabel * labelsDim} size={32} fill="#eef4d8" />
								<MapLabel at={[548, 462]} z={z / beLabelScale} text="BELGIUM" opacity={beLabel} size={28} fill="#ffe9ad" />
							</>
						)}
					</div>
					<div style={{position: 'absolute', inset: 0, boxShadow: 'inset 0 0 220px rgba(0,0,0,.55)', pointerEvents: 'none'}} />
				</AbsoluteFill>
			) : null}

			{/* ================= Cards ================= */}
			{hideText ? null : (
				<>
					<Card kicker={null} text="SCHLIEFFEN PLAN" opacity={titleCard} />
					<Card kicker="SCHLIEFFEN PLAN" text="FRANCE FIRST." opacity={franceCard} />
					<Card kicker="SCHLIEFFEN PLAN" text="THEN RUSSIA." opacity={russiaCard} />
					<Card kicker="SCHLIEFFEN PLAN" text={null} opacity={kickerOnly} />
				</>
			)}

			{/* ================= Frame 0 = SC11's last frame; keeps pushing into the wall map's Germany ================= */}
			{frame < 30 && !hideStill ? (
				<AbsoluteFill style={{scale: stillScale, transformOrigin: '960px 500px', opacity: stillOpacity}}>
					<Img
						src={staticFile('qa/SC12/continuity/SC11_final_last_frame.png')}
						style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}
					/>
				</AbsoluteFill>
			) : null}
			{flash > 0 ? <AbsoluteFill style={{backgroundColor: '#fffaf0', opacity: flash}} /> : null}
		</AbsoluteFill>
	);
};
