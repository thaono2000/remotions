import React, {useMemo} from 'react';
import {Img, staticFile} from 'remotion';

/**
 * SC07 wrong-turn beat (global SC07 frames 210–419), V5 staging.
 *
 * Camera stands in Franz-Joseph-Straße looking at Appel Quay
 * (`sc07_bg_wrong_turn_franzjoseph_v5_graded.png`). The car comes out from
 * behind the delicatessen corner in side profile, drives right along the quay,
 * curves into the side street toward the viewer, switches to the approved
 * front-right ¾ view where the curve's tangent matches that view's heading,
 * rolls forward along its own heading, brakes and stops. A same-axis punch-in
 * then shows the driver's reaction.
 *
 * All geometry is authored in plate pixels (1672×941) and converted to the
 * 1920×1080 composition; car scale follows the plate's perspective.
 */

const asset = (name: string) => staticFile(`assets/${name}`);

export const WRONG_TURN_START = 210;
export const WRONG_TURN_END = 420;

// Timeline (global SC07 frames)
const SLOW_START = 240;
const SLOW_END = 280;
const BRAKE_START = 300;
const STOP_FRAME = 344;
const PUNCH_IN_FRAME = 384;
const REACTION_FRAME = 396;

// Plate geometry
const PLATE_W = 1672;
const S = 1920 / PLATE_W; // plate px -> composition px
const HORIZON = 390;
const CAM_HEIGHT_M = 1.95;
const QUAY_Y = 537;

type Pt = [number, number];

type Wheel = {cx: number; cy: number; bx: number; by: number; tilt: number};

type CarView = {
	src: string;
	width: number;
	height: number;
	// Path anchor (asset px): silhouette-centroid x on the ground line, so the
	// visible car stays put when the pose changes.
	groundX: number;
	groundY: number;
	rearContact: Pt;
	frontContact: Pt;
	// Asset px per metre; scale = plate px per metre at the ground point / this.
	assetPxPerMetre: number;
	wheels: Wheel[];
	// Frame correction for sprites drawn at a different scale/offset (top-left origin).
	fix?: {scale: number; dx: number};
};

const PROFILE: CarView = {
	src: 'sc07_motorcade_side_profile_v2.png',
	width: 1672,
	height: 941,
	groundX: 780,
	groundY: 895,
	rearContact: [258, 886],
	frontContact: [1446, 905],
	assetPxPerMetre: 371,
	wheels: [
		{cx: 258, cy: 735, bx: 97, by: 97, tilt: 0},
		{cx: 1446, cy: 756, bx: 97, by: 97, tilt: 0},
	],
};

// Approved SC06 front-right ¾ car; wheel circles are the approved SC06 config
// (157,438 r42 / 718,512 r54 in 1050-wide units) converted to asset px.
const FRONT34: CarView = {
	src: 'sc06_motorcade_cutout_v2.png',
	width: 1672,
	height: 941,
	groundX: 828,
	groundY: 881,
	rearContact: [250, 827],
	frontContact: [1143, 936],
	// Same scale as the profile sprite: plume-to-ground heights differ by only
	// 3%, so the pose change does not read as a size change.
	assetPxPerMetre: 371,
	wheels: [
		{cx: 250, cy: 697.5, bx: 66.9, by: 66.9, tilt: 0},
		{cx: 1143.3, cy: 815.3, bx: 86, by: 86, tilt: 0},
	],
};

// driver_reaction_v2 is drawn ~4% smaller and 36 px right of the SC06 frame
// (silhouette IoU search: ×1.04, −36 px → IoU 0.890).
const REACTION_FIX = {scale: 1.04, dx: -36};
const REACTION_SRC = 'sc07_motorcade_driver_reaction_v2.png';

const perspectiveScale = (view: CarView, groundY: number) =>
	(groundY - HORIZON) / CAM_HEIGHT_M / view.assetPxPerMetre;

// ---- Ground path (plate px) -------------------------------------------------
const P_START: Pt = [120, QUAY_Y]; // hidden behind the corner building
const P_QUAY_END: Pt = [560, QUAY_Y];
const P_CURVE_CTRL: Pt = [720, QUAY_Y];
const P_CURVE_END: Pt = [860, 575];
const HEADING = Math.atan2(
	FRONT34.frontContact[1] - FRONT34.rearContact[1],
	FRONT34.frontContact[0] - FRONT34.rearContact[0],
);
// Roll forward along the heading until the bumper/far front wheel is ~38 plate
// px short of the right kerb (measured kerb line: (1225,600)→(1290,640)).
const STOP_RUN = 100;
const P_STOP: Pt = [
	P_CURVE_END[0] + STOP_RUN * Math.cos(HEADING),
	P_CURVE_END[1] + STOP_RUN * Math.sin(HEADING),
];

const quad = (a: Pt, b: Pt, c: Pt, t: number): Pt => {
	const u = 1 - t;
	return [
		u * u * a[0] + 2 * u * t * b[0] + t * t * c[0],
		u * u * a[1] + 2 * u * t * b[1] + t * t * c[1],
	];
};

// Curve parameter where the tangent slope equals the front-¾ heading.
const SWAP_T = (() => {
	const d1: Pt = [
		P_CURVE_CTRL[0] - P_QUAY_END[0],
		P_CURVE_CTRL[1] - P_QUAY_END[1],
	];
	const d2: Pt = [
		P_CURVE_END[0] - P_CURVE_CTRL[0],
		P_CURVE_END[1] - P_CURVE_CTRL[1],
	];
	const m = Math.tan(HEADING);
	const t = (m * d1[0] - d1[1]) / (d2[1] - d1[1] - m * (d2[0] - d1[0]));
	return Math.min(1, Math.max(0, t));
})();

type Sample = {pt: Pt; s: number; isFront: boolean};

const buildPath = (): Sample[] => {
	const samples: Sample[] = [{pt: P_START, s: 0, isFront: false}];
	let s = 0;
	let prev: Pt = P_START;
	const push = (pt: Pt, isFront: boolean) => {
		s += Math.hypot(pt[0] - prev[0], pt[1] - prev[1]);
		samples.push({pt, s, isFront});
		prev = pt;
	};
	for (let i = 1; i <= 80; i++) {
		push([P_START[0] + ((P_QUAY_END[0] - P_START[0]) * i) / 80, QUAY_Y], false);
	}
	for (let i = 1; i <= 200; i++) {
		const t = i / 200;
		push(quad(P_QUAY_END, P_CURVE_CTRL, P_CURVE_END, t), t >= SWAP_T);
	}
	for (let i = 1; i <= 80; i++) {
		const t = i / 80;
		push(
			[
				P_CURVE_END[0] + (P_STOP[0] - P_CURVE_END[0]) * t,
				P_CURVE_END[1] + (P_STOP[1] - P_CURVE_END[1]) * t,
			],
			true,
		);
	}
	return samples;
};

const atLength = (samples: Sample[], l: number): Sample => {
	if (l <= 0) return samples[0];
	const last = samples[samples.length - 1];
	if (l >= last.s) return last;
	let lo = 0;
	let hi = samples.length - 1;
	while (hi - lo > 1) {
		const mid = (lo + hi) >> 1;
		if (samples[mid].s < l) lo = mid;
		else hi = mid;
	}
	const a = samples[lo];
	const b = samples[hi];
	const f = (l - a.s) / (b.s - a.s);
	return {
		pt: [a.pt[0] + (b.pt[0] - a.pt[0]) * f, a.pt[1] + (b.pt[1] - a.pt[1]) * f],
		s: l,
		isFront: b.isFront,
	};
};

// Relative world speed per frame: cruise, slow for the corner, turn, brake.
const speedAt = (f: number): number => {
	if (f < SLOW_START) return 1;
	if (f < SLOW_END)
		return 1 - 0.55 * ((f - SLOW_START) / (SLOW_END - SLOW_START));
	if (f < BRAKE_START) return 0.45;
	if (f < STOP_FRAME)
		return 0.45 * (1 - (f - BRAKE_START) / (STOP_FRAME - BRAKE_START));
	return 0;
};

type CarState = {
	view: CarView;
	ground: Pt; // plate px
	scale: number; // asset px -> plate px
	wheelAngle: number;
};

const buildTable = (): CarState[] => {
	const samples = buildPath();
	const total = samples[samples.length - 1].s;
	const frames: number[] = [];
	for (let f = WRONG_TURN_START; f < WRONG_TURN_END; f++) frames.push(f);
	// Screen travel per unit of world distance grows as the car comes closer.
	const persp = (y: number) => (y - HORIZON) / (QUAY_Y - HORIZON);
	const simulate = (c: number) => {
		const ls: number[] = [];
		let l = 0;
		for (const f of frames) {
			ls.push(l);
			l += c * speedAt(f) * persp(atLength(samples, l).pt[1]);
		}
		return {ls, end: l};
	};
	let lo = 0;
	let hi = 100;
	for (let i = 0; i < 60; i++) {
		const mid = (lo + hi) / 2;
		if (simulate(mid).end > total) hi = mid;
		else lo = mid;
	}
	const c = lo;
	const {ls} = simulate(c);
	const tyreRadiusPlate = 146 * perspectiveScale(PROFILE, QUAY_Y);
	let world = 0;
	return frames.map((f, i) => {
		const smp = atLength(samples, ls[i]);
		const view = smp.isFront ? FRONT34 : PROFILE;
		const state: CarState = {
			view,
			ground: smp.pt,
			scale: perspectiveScale(view, smp.pt[1]),
			wheelAngle: (world * c) / tyreRadiusPlate,
		};
		world += speedAt(f);
		return state;
	});
};

// ---- Rendering --------------------------------------------------------------
const ellipsePolygon = (w: Wheel, view: CarView, pad: number) => {
	const rad = (w.tilt * Math.PI) / 180;
	const pts: string[] = [];
	for (let i = 0; i < 36; i++) {
		const t = (i / 36) * Math.PI * 2;
		const ex = (w.bx + pad) * Math.cos(t);
		const ey = (w.by + pad) * Math.sin(t);
		const x = w.cx + ex * Math.cos(rad) - ey * Math.sin(rad);
		const y = w.cy + ex * Math.sin(rad) + ey * Math.cos(rad);
		pts.push(
			`${((x / view.width) * 100).toFixed(3)}% ${((y / view.height) * 100).toFixed(3)}%`,
		);
	}
	return `polygon(${pts.join(',')})`;
};

// Rotation of a projected wheel: M = A · R(θ) · A⁻¹, A = R(tilt) · diag(bx, by).
const wheelMatrix = (w: Wheel, theta: number) => {
	const r = (w.tilt * Math.PI) / 180;
	const [c, s] = [Math.cos(r), Math.sin(r)];
	const A = [
		[c * w.bx, -s * w.by],
		[s * w.bx, c * w.by],
	];
	const det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
	const Ai = [
		[A[1][1] / det, -A[0][1] / det],
		[-A[1][0] / det, A[0][0] / det],
	];
	const [ct, st] = [Math.cos(theta), Math.sin(theta)];
	const mul = (X: number[][], Y: number[][]) => [
		[
			X[0][0] * Y[0][0] + X[0][1] * Y[1][0],
			X[0][0] * Y[0][1] + X[0][1] * Y[1][1],
		],
		[
			X[1][0] * Y[0][0] + X[1][1] * Y[1][0],
			X[1][0] * Y[0][1] + X[1][1] * Y[1][1],
		],
	];
	const M = mul(
		mul(A, [
			[ct, -st],
			[st, ct],
		]),
		Ai,
	);
	return `matrix(${M[0][0]}, ${M[1][0]}, ${M[0][1]}, ${M[1][1]}, 0, 0)`;
};

const Car: React.FC<{
	view: CarView;
	ground: Pt;
	scale: number;
	wheelAngle: number | null;
	jolt?: number;
}> = ({view, ground, scale, wheelAngle, jolt = 0}) => {
	const k = scale * S;
	const gx = ground[0] * S;
	const gy = ground[1] * S;
	const left = gx - view.groundX * k;
	const top = gy - view.groundY * k;
	const [rx, ry] = view.rearContact;
	const [fx, fy] = view.frontContact;
	const shadowAngle = Math.atan2(fy - ry, fx - rx);
	const shadowLen = Math.hypot(fx - rx, fy - ry) * k;
	const shadowCx = left + ((rx + fx) / 2) * k;
	const shadowCy = top + ((ry + fy) / 2) * k;
	const shadowH = 110 * k;
	const fix = view.fix ?? {scale: 1, dx: 0};
	return (
		<>
			<div
				style={{
					position: 'absolute',
					left: shadowCx - (shadowLen * 1.4) / 2,
					top: shadowCy - shadowH / 2,
					width: shadowLen * 1.4,
					height: shadowH,
					borderRadius: '50%',
					transform: `rotate(${shadowAngle}rad)`,
					background:
						'radial-gradient(ellipse, rgba(10,12,15,.5), rgba(10,12,15,.22) 55%, transparent 72%)',
				}}
			/>
			<div
				style={{
					position: 'absolute',
					left: left + fix.dx * k,
					top: top + jolt,
					width: view.width * k * fix.scale,
					height: view.height * k * fix.scale,
				}}
			>
				<Img
					src={asset(view.src)}
					alt=""
					style={{position: 'absolute', width: '100%', height: '100%'}}
				/>
				{wheelAngle === null
					? null
					: view.wheels.map((w) => (
							<div
								key={w.cx}
								style={{
									position: 'absolute',
									inset: 0,
									clipPath: ellipsePolygon(w, view, 6),
								}}
							>
								<Img
									src={asset(view.src)}
									alt=""
									style={{
										position: 'absolute',
										width: '100%',
										height: '100%',
										transformOrigin: `${(w.cx / view.width) * 100}% ${(w.cy / view.height) * 100}%`,
										transform: wheelMatrix(w, wheelAngle),
									}}
								/>
							</div>
						))}
			</div>
		</>
	);
};

const fullFrame: React.CSSProperties = {
	position: 'absolute',
	inset: 0,
	width: '100%',
	height: '100%',
	objectFit: 'cover',
};

export const PlateBackground: React.FC = () => (
	<Img
		src={asset('sc07_bg_wrong_turn_franzjoseph_v5_graded.png')}
		alt=""
		style={fullFrame}
	/>
);

const PlateOccluders: React.FC = () => (
	<Img
		src={asset('sc07_fg_franzjoseph_v5_occluders.png')}
		alt=""
		style={fullFrame}
	/>
);

const STOP_SCALE = perspectiveScale(FRONT34, P_STOP[1]);

/** The stopped car exactly where the wrong-turn beat leaves it (45° sprites only). */
export const StoppedCarOnPlate: React.FC<{src: string; jolt?: number}> = ({
	src,
	jolt = 0,
}) => (
	<Car
		view={{
			...FRONT34,
			src,
			fix: src === REACTION_SRC ? REACTION_FIX : undefined,
		}}
		ground={P_STOP}
		scale={STOP_SCALE}
		wheelAngle={null}
		jolt={jolt}
	/>
);

// Same-axis punch-in for the reaction, framed on the driver.
const PUNCH_SCALE = 2.0;
const DRIVER_POINT: Pt = [860, 300]; // FRONT34 asset px
const DRIVER_TARGET: Pt = [1000, 470]; // composition px

export const SC07WrongTurnShot: React.FC<{frame: number}> = ({frame}) => {
	const table = useMemo(buildTable, []);
	const state =
		table[Math.max(0, Math.min(table.length - 1, frame - WRONG_TURN_START))];
	const reacting = frame >= REACTION_FRAME;
	const view: CarView = reacting
		? {...FRONT34, src: REACTION_SRC, fix: REACTION_FIX}
		: state.view;

	const k = STOP_SCALE * S;
	const driverX = P_STOP[0] * S + (DRIVER_POINT[0] - FRONT34.groundX) * k;
	const driverY = P_STOP[1] * S + (DRIVER_POINT[1] - FRONT34.groundY) * k;
	const origin: Pt = [
		(PUNCH_SCALE * driverX - DRIVER_TARGET[0]) / (PUNCH_SCALE - 1),
		(PUNCH_SCALE * driverY - DRIVER_TARGET[1]) / (PUNCH_SCALE - 1),
	];

	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				overflow: 'hidden',
				transformOrigin: `${origin[0]}px ${origin[1]}px`,
				transform:
					frame >= PUNCH_IN_FRAME ? `scale(${PUNCH_SCALE})` : undefined,
			}}
		>
			<PlateBackground />
			<Car
				view={view}
				ground={state.ground}
				scale={state.scale}
				wheelAngle={reacting ? null : state.wheelAngle}
			/>
			<PlateOccluders />
		</div>
	);
};
