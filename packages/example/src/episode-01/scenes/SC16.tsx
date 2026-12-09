import React from 'react';
import {
	AbsoluteFill,
	Easing,
	getInputProps,
	Img,
	interpolate,
	staticFile,
	useCurrentFrame,
} from 'remotion';

const WIDTH = 1920;
const HEIGHT = 1080;
const MAP_W = 1672;
const MAP_H = 941;
const TRENCH_W = 1672;
const TRENCH_H = 941;
const CLAMP = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const EASE = Easing.inOut(Easing.cubic);
const asset = (name: string) => staticFile(`assets/${name}`);
const qaAsset = (name: string) => staticFile(`qa/SC16/continuity/${name}`);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const progress = (frame: number, from: number, to: number, easing = EASE) =>
	interpolate(frame, [from, to], [0, 1], {...CLAMP, easing});

type Point = readonly [number, number];
type Crop = {readonly x: number; readonly y: number; readonly w: number};

const AISNE: Point[] = [
	[529, 497],
	[534, 502],
	[546, 505],
	[567, 507],
];
const NORTH: Point[] = [
	[529, 497],
	[524, 488],
	[526, 481],
	[530, 473],
	[528, 465],
	[521, 453],
];
const SOUTH: Point[] = [
	[567, 507],
	[570, 513],
	[578, 513],
	[582, 520],
	[587, 527],
	[585, 535],
	[584, 542],
	[583, 549],
];
const FRONT = [
	...NORTH.slice().reverse(),
	...AISNE.slice(1),
	...SOUTH.slice(1),
];

const toPath = (points: Point[]) =>
	points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');

const offsetPolyline = (points: Point[], distance: number): Point[] =>
	points.map(([x, y], i) => {
		const before = points[Math.max(0, i - 1)];
		const after = points[Math.min(points.length - 1, i + 1)];
		const dx = after[0] - before[0];
		const dy = after[1] - before[1];
		const magnitude = Math.max(0.001, Math.hypot(dx, dy));
		return [
			x - (dy / magnitude) * distance,
			y + (dx / magnitude) * distance,
		] as Point;
	});

const MapLine: React.FC<{
	readonly path: string;
	readonly reveal: number;
	readonly pulse?: number;
	readonly opacity?: number;
}> = ({path, reveal, pulse = 1, opacity = 1}) => (
	<g opacity={opacity}>
		<path
			d={path}
			fill="none"
			stroke="#f1e6cf"
			strokeWidth={2.9 * pulse}
			strokeLinecap="round"
			strokeLinejoin="round"
			pathLength={1000}
			strokeDasharray={1000}
			strokeDashoffset={(1 - reveal) * 1000}
		/>
		<path
			d={path}
			fill="none"
			stroke="#3a2418"
			strokeWidth={1.9 * pulse}
			strokeLinecap="round"
			strokeLinejoin="round"
			pathLength={1000}
			strokeDasharray={1000}
			strokeDashoffset={(1 - reveal) * 1000}
		/>
	</g>
);

const MapLabel: React.FC<{
	readonly children: React.ReactNode;
	readonly x: number;
	readonly y: number;
	readonly opacity: number;
}> = ({children, x, y, opacity}) => (
	<text
		x={x}
		y={y}
		fill="#f4ead7"
		fontFamily="Arial, sans-serif"
		fontSize={6.2}
		fontWeight={800}
		letterSpacing={0.8}
		textAnchor="middle"
		paintOrder="stroke"
		stroke="#17212a"
		strokeWidth={1.5}
		opacity={opacity}
	>
		{children}
	</text>
);

const Headline: React.FC<{readonly text: string; readonly opacity: number}> = ({
	text,
	opacity,
}) =>
	opacity < 0.01 ? null : (
		<div
			style={{
				position: 'absolute',
				top: 46,
				left: 0,
				right: 0,
				display: 'flex',
				justifyContent: 'center',
				opacity,
				translate: `0 ${(1 - opacity) * -16}px`,
			}}
		>
			<div
				style={{
					padding: '15px 32px 17px',
					background: 'rgba(13, 21, 28, .86)',
					borderBottom: '5px solid #c9a568',
					color: '#f5eddd',
					fontFamily: 'Georgia, serif',
					fontSize: 48,
					fontWeight: 700,
					letterSpacing: 1.2,
					lineHeight: 1.1,
					textShadow: '0 3px 10px rgba(0,0,0,.45)',
					whiteSpace: 'nowrap',
				}}
			>
				{text}
			</div>
		</div>
	);

const CropImage: React.FC<{
	readonly crop: Crop;
	readonly children?: React.ReactNode;
	readonly filter?: string;
}> = ({crop, children, filter}) => {
	const scale = WIDTH / crop.w;
	return (
		<AbsoluteFill style={{overflow: 'hidden', filter}}>
			<Img
				src={asset('bg_trench_day.png')}
				style={{
					position: 'absolute',
					width: TRENCH_W * scale,
					height: TRENCH_H * scale,
					left: -crop.x * scale,
					top: -crop.y * scale,
				}}
			/>
			<div
				style={{
					position: 'absolute',
					width: TRENCH_W,
					height: TRENCH_H,
					left: -crop.x * scale,
					top: -crop.y * scale,
					transform: `scale(${scale})`,
					transformOrigin: 'top left',
				}}
			>
				{children}
			</div>
		</AbsoluteFill>
	);
};

export const SC16: React.FC = () => {
	const frame = useCurrentFrame();
	const hideText = getInputProps().sc16HideText === true;
	// Compress the long front-map explanation into a shorter, readable setup.
	// The reclaimed time is given to the trench reveal, not removed from the scene.
	const mapFrame = frame <= 40 ? frame : Math.min(700, 40 + (frame - 40) * 1.45);
	const trenchFrame = frame + 190;
	const mapOpacity =
		mapFrame < 12
			? 0
			: mapFrame < 40
				? progress(mapFrame, 12, 40)
				: mapFrame < 680
					? 1
					: 1 - progress(mapFrame, 680, 700);
	const trenchOpacity =
		mapFrame < 680 ? 0 : mapFrame < 700 ? progress(mapFrame, 680, 700) : 1;
	const mapX =
		mapFrame < 150
			? 545
			: mapFrame < 240
				? lerp(545, 553, progress(mapFrame, 150, 240))
				: mapFrame < 600
					? 553
					: lerp(553, 526, progress(mapFrame, 600, 680));
	const mapY =
		mapFrame < 150
			? 503
			: mapFrame < 240
				? lerp(503, 500, progress(mapFrame, 150, 240))
				: mapFrame < 600
					? 500
					: lerp(500, 485, progress(mapFrame, 600, 680));
	const mapZoom =
		mapFrame < 150
			? 4.2
			: mapFrame < 240
				? lerp(4.2, 3.4, progress(mapFrame, 150, 240))
				: mapFrame < 600
					? 3.4
					: lerp(3.4, 4.5, progress(mapFrame, 600, 680));
	const mapScale = (WIDTH / MAP_W) * mapZoom;
	const mapTx = WIDTH / 2 - mapX * mapScale;
	const mapTy = HEIGHT / 2 - mapY * mapScale;
	const northReveal = progress(mapFrame, 240, 330);
	const southReveal = progress(mapFrame, 350, 420);
	const northSeaLabel = progress(mapFrame, 318, 330);
	const swissLabel = progress(mapFrame, 408, 420);
	const cardIn = hideText ? 0 : progress(mapFrame, 450, 470);
	const cardOut = hideText ? 0 : 1 - progress(mapFrame, 540, 556);
	const cardOpacity = Math.min(cardIn, cardOut);
	const linePulse =
		frame >= 70 && frame < 90
			? 1 + 0.4 * Math.sin(((frame - 70) / 20) * Math.PI)
			: 1;
	// Advance the trench-line separation into the map hold, matching the old frame-570 state exactly.
	const splitAt570 = progress(570, 550, 600);
	const split =
		mapFrame < 450
			? 0
			: mapFrame < 570
				? splitAt570 * progress(mapFrame, 450, 570, Easing.in(Easing.quad))
				: progress(mapFrame, 550, 600);
	const trenchCrane =
		trenchFrame < 730
			? 0
			: trenchFrame < 810
				? progress(trenchFrame, 730, 810) * 0.03
				: 0.03 + progress(trenchFrame, 810, 860) * 0.97;
	const trenchCrop: Crop = {
		x: lerp(0, 230, trenchCrane),
		y: lerp(0, 238, trenchCrane),
		w: lerp(1000, 1250, trenchCrane),
	};
	const exitPush = progress(frame, 1036, 1120);
	const trenchExit: Crop = {
		x: lerp(230, 840, exitPush),
		y: lerp(238, 509, exitPush),
		w: lerp(1250, 768, exitPush),
	};
	const activeCrop = frame >= 1020 ? trenchExit : trenchCrop;
	const trenchFilter =
		frame < 1020
			? undefined
			: `saturate(${lerp(1, 0.85, progress(frame, 1020, 1120))})`;
	const soldierHeight = 306;
	const soldierAlphaBottom = 1406 / 1448;
	const soldierTop = 880 - soldierHeight * soldierAlphaBottom;
	const titleOpacity = hideText
		? 0
		: progress(frame, 900, 920) * (1 - progress(frame, 1020, 1036));
	const drizzle = frame < 1020 ? 0 : 0.35 * progress(frame, 1020, 1120);

	return (
		<AbsoluteFill style={{backgroundColor: '#101a20', overflow: 'hidden'}}>
			{/* Frame 0 exactly inherits the actual SC15 final image; dissolve into the map. */}
			{frame < 40 ? (
				<Img
					src={qaAsset('SC15_final_last_frame.png')}
					style={{
						position: 'absolute',
						inset: 0,
						width: WIDTH,
						height: HEIGHT,
						opacity: 1 - progress(frame, 12, 40),
					}}
				/>
			) : null}

			{/* One map camera contains every map line and label, so overlays cannot drift. */}
			{frame >= 12 && mapFrame < 700 ? (
				<AbsoluteFill style={{opacity: mapOpacity, overflow: 'hidden'}}>
					<div
						style={{
							position: 'absolute',
							width: MAP_W,
							height: MAP_H,
							left: 0,
							top: 0,
							transform: `translate(${mapTx}px, ${mapTy}px) scale(${mapScale})`,
							transformOrigin: 'top left',
						}}
					>
						<Img
							src={asset('bg_euro_map_new.png')}
							style={{
								position: 'absolute',
								inset: 0,
								width: MAP_W,
								height: MAP_H,
							}}
						/>
						<svg
							viewBox={`0 0 ${MAP_W} ${MAP_H}`}
							width={MAP_W}
							height={MAP_H}
							style={{position: 'absolute', inset: 0, overflow: 'visible'}}
						>
							{/* Stable Aisne front; north and south extensions arrive in separate readable beats. */}
							<MapLine
								path={toPath(AISNE)}
								reveal={1}
								pulse={linePulse}
								opacity={1 - split}
							/>
							<MapLine
								path={toPath(NORTH)}
								reveal={northReveal}
								opacity={1 - split}
							/>
							<MapLine
								path={toPath(SOUTH)}
								reveal={southReveal}
								opacity={1 - split}
							/>
							{mapFrame >= 550 ? (
								<g opacity={split}>
									<MapLine
										path={toPath(offsetPolyline(FRONT, 1.8))}
										reveal={1}
									/>
									<MapLine
										path={toPath(offsetPolyline(FRONT, -1.8))}
										reveal={1}
									/>
								</g>
							) : null}
							{!hideText ? (
								<>
									<MapLabel x={505} y={430} opacity={northSeaLabel}>
										NORTH SEA
									</MapLabel>
									<MapLabel x={612} y={567} opacity={swissLabel}>
										SWITZERLAND
									</MapLabel>
								</>
							) : null}
						</svg>
					</div>
					{hideText ? null : (
						<Headline
							text="FROM SWITZERLAND TO THE NORTH SEA"
							opacity={cardOpacity}
						/>
					)}
				</AbsoluteFill>
			) : null}

			{/* The downward camera move reveals a mature trench system and the already-crouched Tommy. */}
			{mapFrame >= 680 ? (
				<AbsoluteFill style={{opacity: trenchOpacity}}>
					<CropImage crop={activeCrop} filter={trenchFilter}>
						<div
							style={{
								position: 'absolute',
								left: 600,
								top: 880,
								width: 230,
								height: 28,
								borderRadius: '50%',
								background: 'rgba(11, 10, 8, .42)',
								filter: 'blur(8px)',
								opacity: 1,
							}}
						/>
						<Img
							src={asset('crouching_wwi_soldier_with_rifle.png')}
							style={{
								position: 'absolute',
								width: soldierHeight * (1086 / 1448),
								height: soldierHeight,
								left: 720 - (soldierHeight * (1086 / 1448)) / 2,
								top: soldierTop,
								transformOrigin: 'center bottom',
							}}
						/>
					</CropImage>
					{hideText ? null : (
						<Headline text="TRENCH WARFARE" opacity={titleOpacity} />
					)}
					{drizzle > 0 ? (
						<svg
							width={WIDTH}
							height={HEIGHT}
							style={{
								position: 'absolute',
								inset: 0,
								opacity: drizzle,
								pointerEvents: 'none',
							}}
						>
							{Array.from({length: 12}, (_, i) => {
								const x = (i * 173 + 37) % WIDTH;
								const y = (i * 241 + 51) % HEIGHT;
								const drift = ((frame - 1020) * (0.45 + (i % 3) * 0.1)) % 42;
								return (
									<line
										key={i}
										x1={x - drift}
										y1={y}
										x2={x}
										y2={y + 17}
										stroke="#c8d1d5"
										strokeOpacity={0.32}
										strokeWidth={1.2}
									/>
								);
							})}
						</svg>
					) : null}
				</AbsoluteFill>
			) : null}
		</AbsoluteFill>
	);
};
