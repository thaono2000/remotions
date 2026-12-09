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

// SC14 — The Whole Server Joins (playbook V4 scene SC16; episode numbering = playbook − 2).
// Blueprint: reports/SC14_composition_blueprint.md (1200 frames, 3 visual worlds + inherited SC13 frame).
// World 1: scene_p3_09_war_posters_everywhere.png — individual non-Italian poster tiles, then the street window.
// World 2: canonical bg_euro_map_new.png + exact sc03-country-masks inside one MapCamera/MapWorld (two camps, mobilisation).
// World 3: scene_p3_10_world_war_begins.png — crops only (x ≤ 1250, y ≤ 635: no Russia/Italy on the German side, no trench).
// Exit: dissolve back to world 2 (two camps), push to the western border France–Belgium–Germany, no text.

const clamp = {
	extrapolateLeft: 'clamp',
	extrapolateRight: 'clamp',
} as const;

const asset = (name: string) => staticFile(`assets/${name}`);

const GOLD = '#c9a568';

// All three source images are 1672×941.
const SRC_W = 1672;
const SRC_H = 941;

type Win = {x: number; y: number; w: number};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpWin = (a: Win, b: Win, t: number): Win => ({x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t)});

/** Same window, scaled by `k` around an anchor inside it (ax, ay in 0..1). */
const pushWin = (w: Win, k: number, ax = 0.5, ay = 0.5): Win => {
	const h = (w.w * 9) / 16;
	const nw = w.w / k;
	const nh = (nw * 9) / 16;
	return {x: w.x + (w.w - nw) * ax, y: w.y + (h - nh) * ay, w: nw};
};

const ease = Easing.inOut(Easing.cubic);
const prog = (frame: number, a: number, b: number) => interpolate(frame, [a, b], [0, 1], {...clamp, easing: ease});

// ======================================================================
// Text (SC08–SC13 card typography; top-centre headline)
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

// ======================================================================
// Key-scene camera: shows the source window `win` full frame; children live in source px.
// ======================================================================
const KeyShot: React.FC<{
	readonly src: string;
	readonly win: Win;
	readonly dx: number;
	readonly children?: React.ReactNode;
}> = ({src, win, dx, children}) => {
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
					transform: `translate(${-win.x * s + dx}px, ${-win.y * s}px) scale(${s})`,
				}}
			>
				<Img src={asset(src)} style={{position: 'absolute', inset: 0, width: SRC_W, height: SRC_H}} />
				{children}
			</div>
		</AbsoluteFill>
	);
};

// ======================================================================
// Beat 1 — poster tiles: native crops of the NON-Italian posters of scene_p3_09
// (source boxes from reports/SC14_asset_pick.md; the two Italian sheets are never cropped).
// ======================================================================
type Box = readonly [number, number, number, number];

const POSTERS = {
	ukNeeds: [564, 42, 768, 402],
	deRuft: [31, 0, 319, 408],
	frPour: [334, 16, 554, 402],
	ruRodinu: [972, 84, 1108, 402],
	frMobilisation: [157, 413, 392, 545],
	deKaiserliche: [402, 413, 617, 545],
	ruObshchaya: [794, 413, 961, 545],
} as const satisfies Record<string, Box>;

type TileSpec = {box: Box; k: number; cx: number; cy: number; rot: number; at: number};

// Britain (SC13 exit, left third, x ≈ 430–800) is never covered: the posters fill the frame around him.
const TILES: readonly TileSpec[] = [
	{box: POSTERS.ukNeeds, k: 1.6, cx: 1010, cy: 372, rot: -2, at: 14},
	{box: POSTERS.deRuft, k: 1.4, cx: 1395, cy: 362, rot: 2, at: 34},
	{box: POSTERS.frPour, k: 1.0, cx: 200, cy: 238, rot: -2, at: 54},
	{box: POSTERS.ruRodinu, k: 1.05, cx: 1782, cy: 318, rot: 3, at: 72},
	{box: POSTERS.frMobilisation, k: 1.6, cx: 1035, cy: 866, rot: -1, at: 92},
	{box: POSTERS.deKaiserliche, k: 1.6, cx: 1405, cy: 878, rot: 2, at: 110},
	{box: POSTERS.ruObshchaya, k: 1.6, cx: 1760, cy: 862, rot: -3, at: 128},
];

const Tile: React.FC<{readonly t: TileSpec; readonly frame: number; readonly fps: number}> = ({t, frame, fps}) => {
	if (frame < t.at) {
		return null;
	}
	const [x0, y0, x1, y1] = t.box;
	const w = (x1 - x0) * t.k;
	const h = (y1 - y0) * t.k;
	// Slap: full opacity from its first frame, lands from 1.15 → 1.0.
	const land = spring({frame: frame - t.at, fps, config: {damping: 13, stiffness: 240}});
	return (
		<div
			style={{
				position: 'absolute',
				left: t.cx - w / 2,
				top: t.cy - h / 2,
				width: w,
				height: h,
				overflow: 'hidden',
				rotate: `${t.rot}deg`,
				scale: 1.15 - 0.15 * land,
				boxShadow: '4px 6px 10px rgba(0,0,0,.55)',
			}}
		>
			<Img
				src={asset('scene_p3_09_war_posters_everywhere.png')}
				style={{position: 'absolute', left: -x0 * t.k, top: -y0 * t.k, width: SRC_W * t.k, height: SRC_H * t.k}}
			/>
		</div>
	);
};

// Street window of p3_09: newsboy (WAR! EUROPE MOBILIZES), crowd, German troops, truck. No Italian sheet (x ≥ 800, y ≥ 400).
const P9_STREET: Win = {x: 800, y: 400, w: 872};

// ======================================================================
// World 2 — canonical map: MapCamera (only transformed node) → MapWorld (map-local px)
// ======================================================================
const COVER = 1920 / SRC_W;

type Cam = {cx: number; cy: number; s: number};

const CAM_EUROPE: Cam = {cx: 770, cy: 470, s: 1.22};
// Germany centred and sized like the painted Germany at the centre of p3_10 (match for the dissolve).
const CAM_GERMANY: Cam = {cx: 654, cy: 444, s: 2.49};

const lerpCam = (a: Cam, b: Cam, t: number): Cam => ({
	cx: lerp(a.cx, b.cx, t),
	cy: lerp(a.cy, b.cy, t),
	s: Math.exp(lerp(Math.log(a.s), Math.log(b.s), t)),
});

// Return from p3_10 (beat 6): canonical Germany near where the painted Germany sits in the wide p3_10 window
// (as close as the map edge allows), then a slow push to the western border France–Belgium–Germany (handoff to SC15).
const CAM_RETURN: Cam = {cx: 610, cy: 523, s: 1.39};
const CAM_WEST: Cam = {cx: 572, cy: 490, s: 2.9};

const camAt = (frame: number): Cam => {
	if (frame < 820) {
		return {...CAM_EUROPE, s: CAM_EUROPE.s * interpolate(frame, [270, 820], [1, 1.06], clamp)};
	}
	if (frame < 1000) {
		return lerpCam({...CAM_EUROPE, s: CAM_EUROPE.s * 1.06}, CAM_GERMANY, prog(frame, 820, 872));
	}
	if (frame < 1138) {
		return lerpCam(CAM_RETURN, CAM_WEST, prog(frame, 1074, 1138));
	}
	return {...CAM_WEST, s: CAM_WEST.s * interpolate(frame, [1138, 1199], [1, 1.015], clamp)};
};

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

// SC03 camp colours.
const ENTENTE = '#6f9fc8';
const CENTRAL = '#c8785d';
const ENTENTE_LABEL = '#bcd6ef';
const CENTRAL_LABEL = '#f2bea6';
const ENTENTE_ARROW = '#d4e6f8';
const CENTRAL_ARROW = '#f6c6ae';
const INK = '#0a1218';

/**
 * A camp member: the base map's own pixels cut by the exact mask (above the dim layer),
 * re-coloured to the camp hue (blend `color` keeps the painted texture), plus a light wash.
 */
const CampCountry: React.FC<{readonly mask: string; readonly on: number; readonly tint: string; readonly strength: number}> = ({
	mask,
	on,
	tint,
	strength,
}) =>
	on <= 0.001 ? null : (
		<div style={{...maskStyle(mask), opacity: on}}>
			<Img src={asset('bg_euro_map_new.png')} style={{position: 'absolute', inset: 0, width: SRC_W, height: SRC_H}} />
			<div style={{position: 'absolute', inset: 0, backgroundColor: tint, mixBlendMode: 'color', opacity: strength}} />
			<div style={{position: 'absolute', inset: 0, backgroundColor: tint, opacity: 0.22 * strength}} />
		</div>
	);

type P = readonly [number, number];

/** Mobilisation arrow: armies move to the frontier. Every tip was checked against the exact masks (stops inside its own country). */
type ArrowSpec = {from: P; tip: P; camp: 'entente' | 'central'; at: number; dash: boolean};

const ARROWS: readonly ArrowSpec[] = [
	{from: [470, 548], tip: [566, 522], camp: 'entente', at: 700, dash: false}, // France → eastern frontier
	{from: [680, 445], tip: [598, 474], camp: 'central', at: 712, dash: false}, // Germany → western frontier
	{from: [705, 425], tip: [792, 425], camp: 'central', at: 724, dash: false}, // Germany → eastern frontier
	{from: [1000, 410], tip: [832, 424], camp: 'entente', at: 736, dash: false}, // Russia → German frontier
	{from: [1050, 455], tip: [985, 492], camp: 'entente', at: 748, dash: false}, // Russia → Austro-Hungarian frontier
	{from: [800, 590], tip: [850, 606], camp: 'central', at: 760, dash: false}, // Austria-Hungary → Serbian frontier
	{from: [880, 505], tip: [938, 492], camp: 'central', at: 772, dash: false}, // Austria-Hungary → Russian frontier (Galicia)
	{from: [455, 412], tip: [500, 476], camp: 'entente', at: 784, dash: true}, // Britain → across the Channel to France
];

const ARROW_W = 6;
const HEAD = 9.5;

const MobArrow: React.FC<{readonly a: ArrowSpec; readonly frame: number; readonly opacity: number}> = ({a, frame, opacity}) => {
	const t = interpolate(frame, [a.at, a.at + 18], [0, 1], {...clamp, easing: Easing.out(Easing.quad)});
	if (t <= 0.001 || opacity <= 0.001) {
		return null;
	}
	const dx = a.tip[0] - a.from[0];
	const dy = a.tip[1] - a.from[1];
	const L = Math.hypot(dx, dy);
	const ux = dx / L;
	const uy = dy / L;
	const hl = HEAD * 1.25;
	const hw = HEAD * 0.8;
	// the whole arrow (shaft + head) grows from `from`; the tip never passes a.tip
	const tipNow: P = [a.from[0] + dx * t, a.from[1] + dy * t];
	const shaftEnd: P = [tipNow[0] - ux * hl, tipNow[1] - uy * hl];
	const showShaft = L * t > hl;
	const l: P = [shaftEnd[0] - uy * hw, shaftEnd[1] + ux * hw];
	const r: P = [shaftEnd[0] + uy * hw, shaftEnd[1] - ux * hw];
	const fill = a.camp === 'entente' ? ENTENTE_ARROW : CENTRAL_ARROW;
	const d = `M ${a.from[0]} ${a.from[1]} L ${shaftEnd[0].toFixed(2)} ${shaftEnd[1].toFixed(2)}`;
	const dash = a.dash ? '7 5' : undefined;
	return (
		<g opacity={opacity}>
			{showShaft ? (
				<>
					<path d={d} fill="none" stroke={INK} strokeWidth={ARROW_W + 3.2} strokeDasharray={dash} strokeLinecap="butt" />
					<path d={d} fill="none" stroke={fill} strokeWidth={ARROW_W} strokeDasharray={dash} strokeLinecap="butt" />
				</>
			) : null}
			<path
				d={`M ${tipNow[0]} ${tipNow[1]} L ${l[0]} ${l[1]} L ${r[0]} ${r[1]} Z`}
				fill={fill}
				stroke={INK}
				strokeWidth={1.6}
				strokeLinejoin="round"
			/>
		</g>
	);
};

/** Label anchored at a map-local point, counter-scaled to a constant on-screen size (lives inside MapWorld). */
const MapLabel: React.FC<{
	readonly at: P;
	readonly z: number;
	readonly lines: string[];
	readonly opacity: number;
	readonly size: number;
	readonly fill: string;
}> = ({at, z, lines, opacity, size, fill}) =>
	opacity <= 0.001 ? null : (
		<div style={{position: 'absolute', left: at[0], top: at[1], transformOrigin: '0 0', scale: 1 / z}}>
			<svg width={10} height={10} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
				<text
					x={0}
					y={(-(lines.length - 1) * size * 1.1) / 2}
					textAnchor="middle"
					dominantBaseline="middle"
					fontFamily="Arial, sans-serif"
					fontWeight={800}
					fontSize={size}
					letterSpacing={2.5}
					fill={fill}
					stroke="#091117"
					strokeWidth={6}
					paintOrder="stroke"
					strokeLinejoin="round"
					opacity={opacity}
				>
					{lines.map((l, k) => (
						<tspan key={l} x={0} dy={k === 0 ? 0 : size * 1.1}>
							{l}
						</tspan>
					))}
				</text>
			</svg>
		</div>
	);

// Label anchors (map-local; SC03/SC12 anchors adjusted so no label meets an arrow).
const LABELS = {
	france: [478, 578] as P,
	russia: [1200, 280] as P,
	britain: [440, 372] as P,
	belgium: [556, 458] as P,
	serbia: [873, 646] as P,
	germany: [690, 502] as P,
	austriaHungary: [800, 542] as P,
};

// ======================================================================
// World 3 — scene_p3_10 windows (source px). Hard limits: x + w ≤ 1250 (Italian flag at x ≥ 1260,
// Russian officer x ≥ 1400), bottom ≤ 635 (barbed-wire stakes from y ≈ 640; trench foreground below).
// ======================================================================
// Painted map only: right edge 1080 keeps the German officer's head (x ≥ 1095) out of the dissolve, so no figure
// appears at partial opacity; he is revealed by the pull-out instead. Painted Germany lands where CAM_GERMANY puts
// the canonical Germany (screen ≈ (1088, 576), same size).
const P10_MAP: Win = {x: 480, y: 70, w: 600};
const P10_WIDE: Win = {x: 130, y: 0, w: 1100}; // Britain, France, Belgium charging | German officer top right

// ======================================================================
// Scene
// ======================================================================
export const SC14: React.FC = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const props = getInputProps();
	const hideText = props.sc14HideText === true;
	const hideStill = props.sc14HideStill === true;

	// ---------- Beat 1: SC13 dockyard → posters multiply → whip east to the street ----------
	const dockPush = interpolate(frame, [0, 150], [1, 1.035], clamp);
	const grade = interpolate(frame, [2, 20], [0, 1], {...clamp, easing: Easing.out(Easing.quad)});
	const whip = interpolate(frame, [150, 166], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
	const whipBlur = frame >= 150 && frame < 166 ? 24 * Math.sin(Math.PI * whip) : 0;
	const streetWin = pushWin(P9_STREET, interpolate(frame, [160, 280], [1, 1.04], clamp), 0.62, 0.55);
	const card1 = interpolate(frame, [182, 198, 258, 270], [0, 1, 1, 0], clamp);

	// ---------- Beats 2–4: canonical map ----------
	const wipe = interpolate(frame, [266, 288], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
	const dim = interpolate(frame, [292, 312], [0, 0.42], clamp);
	const on = (start: number) => interpolate(frame, [start, start + 16], [0, 1], clamp);
	const labelOn = (start: number) => interpolate(frame, [start + 6, start + 18], [0, 1], clamp);
	const pulse = frame >= 560 && frame < 600 ? 0.25 * Math.sin(((frame - 560) / 40) * Math.PI) : 0;
	const strength = frame >= 1000 ? 0.85 : interpolate(frame, [690, 702], [0.85, 0.7], clamp) + pulse;
	const labelsOut = interpolate(frame, [848, 868], [1, 0], clamp);
	const card2 = interpolate(frame, [520, 540, 688, 704], [0, 1, 1, 0], clamp);
	const arrowsOut = interpolate(frame, [856, 874], [1, 0], clamp);

	const cam = camAt(frame);
	const z = COVER * cam.s;
	const tx = 960 - cam.cx * z;
	const ty = 540 - cam.cy * z;

	// ---------- Beats 5–6: p3_10 ----------
	// map out (dissolve to p3_10) 870–900; map back (dissolve from p3_10) 1058–1074
	const mapOpacity = frame < 1000 ? interpolate(frame, [870, 900], [1, 0], clamp) : interpolate(frame, [1058, 1074], [0, 1], clamp);
	let p10Win: Win;
	if (frame < 912) {
		p10Win = pushWin(P10_MAP, interpolate(frame, [868, 912], [0.97, 1], clamp));
	} else if (frame < 965) {
		p10Win = lerpWin(P10_MAP, P10_WIDE, prog(frame, 912, 965));
	} else {
		// short hold on the wide (a push beyond 1.025 would crop Britain's or Germany's head at the frame edge)
		p10Win = pushWin(P10_WIDE, interpolate(frame, [965, 1074], [1, 1.02], clamp));
	}

	return (
		<AbsoluteFill style={{backgroundColor: '#0d1419', overflow: 'hidden'}}>
			{/* ================= World 3 — scene_p3_10 (beats 5–6) — under the map for the dissolve ================= */}
			{frame >= 866 && frame < 1075 ? <KeyShot src="scene_p3_10_world_war_begins.png" win={p10Win} dx={0} /> : null}

			{/* ================= World 2 — canonical Europe map (beats 2–4) ================= */}
			{(frame >= 266 && frame < 900) || frame >= 1058 ? (
				<AbsoluteFill
					style={{
						opacity: mapOpacity,
						clipPath: `inset(0 0 0 ${(1 - wipe) * 100}%)`,
					}}
				>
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
						{/* Entente (France, Russia, Britain + Belgium). Italy, Serbia, the Ottoman Empire: never filled. */}
						<CampCountry mask="france" on={on(300)} tint={ENTENTE} strength={strength} />
						<CampCountry mask="russia" on={on(320)} tint={ENTENTE} strength={strength} />
						<CampCountry mask="britain" on={on(340)} tint={ENTENTE} strength={strength} />
						<CampCountry mask="belgium" on={on(368)} tint={ENTENTE} strength={strength} />
						{/* Central Powers (Germany, Austria-Hungary) */}
						<CampCountry mask="germany" on={on(460)} tint={CENTRAL} strength={strength} />
						<CampCountry mask="austria-hungary" on={on(480)} tint={CENTRAL} strength={strength} />
						<svg
							width={SRC_W}
							height={SRC_H}
							viewBox={`0 0 ${SRC_W} ${SRC_H}`}
							style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}
						>
							{ARROWS.map((a) => (
								<MobArrow key={`${a.from[0]}-${a.from[1]}`} a={a} frame={frame} opacity={arrowsOut} />
							))}
						</svg>
						{hideText ? null : (
							<>
								<MapLabel at={LABELS.france} z={z} lines={['FRANCE']} opacity={labelOn(300) * labelsOut} size={30} fill={ENTENTE_LABEL} />
								<MapLabel at={LABELS.russia} z={z} lines={['RUSSIA']} opacity={labelOn(320) * labelsOut} size={30} fill={ENTENTE_LABEL} />
								<MapLabel at={LABELS.britain} z={z} lines={['BRITAIN']} opacity={labelOn(340) * labelsOut} size={30} fill={ENTENTE_LABEL} />
								<MapLabel at={LABELS.belgium} z={z} lines={['BELGIUM']} opacity={labelOn(368) * labelsOut} size={20} fill={ENTENTE_LABEL} />
								<MapLabel at={LABELS.serbia} z={z} lines={['SERBIA']} opacity={labelOn(384) * labelsOut} size={20} fill={ENTENTE_LABEL} />
								<MapLabel at={LABELS.germany} z={z} lines={['GERMANY']} opacity={labelOn(460) * labelsOut} size={30} fill={CENTRAL_LABEL} />
								<MapLabel
									at={LABELS.austriaHungary}
									z={z}
									lines={['AUSTRIA-', 'HUNGARY']}
									opacity={labelOn(480) * labelsOut}
									size={24}
									fill={CENTRAL_LABEL}
								/>
							</>
						)}
					</div>
					<div style={{position: 'absolute', inset: 0, boxShadow: 'inset 0 0 220px rgba(0,0,0,.5)', pointerEvents: 'none'}} />
					{hideText ? null : <Card text="TWO CAMPS. ONE CONTINENT." opacity={card2} />}
				</AbsoluteFill>
			) : null}

			{/* ================= World 1b — p3_09 street (beat 1, after the whip) ================= */}
			{frame >= 150 && frame < 290 ? (
				<AbsoluteFill
					style={{
						translate: frame < 166 ? `${(1 - whip) * 1920}px 0` : undefined,
						filter: whipBlur > 0.5 ? `blur(${whipBlur}px)` : undefined,
						clipPath: frame >= 266 ? `inset(0 ${wipe * 100}% 0 0)` : undefined,
					}}
				>
					<KeyShot src="scene_p3_09_war_posters_everywhere.png" win={streetWin} dx={0} />
					{hideText ? null : <Card text="EUROPE GOES TO WAR" opacity={card1} />}
				</AbsoluteFill>
			) : null}

			{/* ================= Frame 0 = SC13's last frame; poster tiles land around Britain ================= */}
			{frame < 166 ? (
				<AbsoluteFill
					style={{
						translate: `${-whip * 1920}px 0`,
						filter: whipBlur > 0.5 ? `blur(${whipBlur}px)` : undefined,
					}}
				>
					<AbsoluteFill style={{scale: dockPush, transformOrigin: '610px 640px'}}>
						{hideStill ? (
							<Img src={asset('bg_london_dockyard.png')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
						) : (
							<Img
								src={staticFile('qa/SC14/continuity/SC13_final_last_frame.png')}
								style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}
							/>
						)}
						{/* grade: the dock steps back, Britain (left third) stays lit */}
						<div
							style={{
								position: 'absolute',
								inset: 0,
								opacity: grade,
								background:
									'radial-gradient(ellipse 22% 48% at 31% 58%, rgba(6,9,13,0) 0%, rgba(6,9,13,0) 55%, rgba(6,9,13,.5) 100%)',
							}}
						/>
						{TILES.map((t) => (
							<Tile key={t.at} t={t} frame={frame} fps={fps} />
						))}
					</AbsoluteFill>
				</AbsoluteFill>
			) : null}
		</AbsoluteFill>
	);
};
