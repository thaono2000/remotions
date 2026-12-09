import React from 'react';
import {
	AbsoluteFill,
	getInputProps,
	Img,
	interpolate,
	staticFile,
	useCurrentFrame,
} from 'remotion';

const WIDTH = 1920;
const HEIGHT = 1080;
const SOURCE_WIDTH = 1672;
const SOURCE_HEIGHT = 941;
const CLAMP = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const CHARGE = 'scene_p4_01_over_the_top_charge.png';
const MACHINE_GUN = 'scene_p4_03_machine_gun_massacre.png';
const VERDUN = 'scene_p4_05_verdun_signpost.png';
const SC17_EXIT_FRAME = 'qa/SC18/continuity/SC17_final_last_frame.png';

type Crop = {x: number; y: number; width: number; height: number};

const FULL: Crop = {x: 0, y: 0, width: SOURCE_WIDTH, height: SOURCE_HEIGHT};
const O1: Crop = {x: 0, y: 0, width: 880, height: 495};
const O_MG: Crop = {x: 872, y: 150, width: 800, height: 450};
const M_WIDE: Crop = FULL;
const M_CLOSE: Crop = {x: 340, y: 150, width: 800, height: 450};
const V_SIGN: Crop = {x: 600, y: 30, width: 800, height: 450};
const V_WIDE: Crop = FULL;
const V_RIGHT: Crop = {x: 500, y: 0, width: 1172, height: 659};

const progress = (frame: number, start: number, end: number) =>
	interpolate(frame, [start, end], [0, 1], CLAMP);

const mixCrop = (from: Crop, to: Crop, amount: number): Crop => ({
	x: from.x + (to.x - from.x) * amount,
	y: from.y + (to.y - from.y) * amount,
	width: from.width + (to.width - from.width) * amount,
	height: from.height + (to.height - from.height) * amount,
});

const cropBetween = (
	frame: number,
	start: number,
	end: number,
	from: Crop,
	to: Crop,
) => mixCrop(from, to, progress(frame, start, end));

const SceneWorld: React.FC<{
	readonly image: string;
	readonly crop: Crop;
	readonly opacity?: number;
	readonly brightness?: number;
	readonly scale?: number;
	readonly x?: number;
	readonly y?: number;
}> = ({image, crop, opacity = 1, brightness = 1, scale = 1, x = 0, y = 0}) => {
	const imageScale = Math.max(WIDTH / crop.width, HEIGHT / crop.height) * scale;
	return (
		<div style={{position: 'absolute', inset: 0, overflow: 'hidden', opacity}}>
			<Img
				alt=""
				src={staticFile(`assets/${image}`)}
				style={{
					position: 'absolute',
					left: WIDTH / 2 - (crop.x + crop.width / 2) * imageScale + x,
					top: HEIGHT / 2 - (crop.y + crop.height / 2) * imageScale + y,
					width: SOURCE_WIDTH * imageScale,
					height: SOURCE_HEIGHT * imageScale,
					filter: `brightness(${brightness})`,
				}}
			/>
		</div>
	);
};

const Card: React.FC<{
	readonly lines: string[];
	readonly opacity: number;
	readonly side?: 'left' | 'right' | 'center';
	readonly top?: number;
	readonly fontSize?: number;
}> = ({lines, opacity, side = 'left', top = 54, fontSize = 52}) => {
	if (opacity <= 0.001) {
		return null;
	}
	return (
		<div
			style={{
				position: 'absolute',
				top,
				...(side === 'left'
					? {left: 56}
					: side === 'right'
						? {right: 56}
						: {left: 0, right: 0}),
				display: 'flex',
				justifyContent:
					side === 'center'
						? 'center'
						: side === 'right'
							? 'flex-end'
							: 'flex-start',
				pointerEvents: 'none',
			}}
		>
			<div
				style={{
					padding: '14px 24px 16px',
					backgroundColor: 'rgba(13, 21, 28, 0.82)',
					borderLeft: side === 'right' ? undefined : '7px solid #c9a568',
					borderRight: side === 'right' ? '7px solid #c9a568' : undefined,
					color: '#f5eddd',
					fontFamily: 'Georgia, serif',
					fontSize,
					fontWeight: 700,
					letterSpacing: 1.1,
					lineHeight: 1.12,
					textAlign: side,
					textShadow: '0 3px 10px rgba(0,0,0,.5)',
					opacity,
					translate: `0 ${(1 - opacity) * 12}px`,
				}}
			>
				{lines.map((line) => (
					<div key={line}>{line}</div>
				))}
			</div>
		</div>
	);
};

const MuzzleGlow: React.FC<{
	readonly x: number;
	readonly y: number;
	readonly opacity: number;
	readonly size?: number;
}> = ({x, y, opacity, size = 210}) => (
	<div
		style={{
			position: 'absolute',
			left: x - size / 2,
			top: y - size / 2,
			width: size,
			height: size,
			borderRadius: '50%',
			background:
				'radial-gradient(circle, rgba(255,232,175,.82) 0%, rgba(255,167,73,.43) 24%, rgba(255,128,42,.12) 48%, transparent 72%)',
			mixBlendMode: 'screen',
			opacity,
			pointerEvents: 'none',
		}}
	/>
);

const Smoke: React.FC<{readonly opacity: number; readonly drift: number}> = ({
	opacity,
	drift,
}) => (
	<div
		style={{
			position: 'absolute',
			inset: 0,
			overflow: 'hidden',
			opacity,
			pointerEvents: 'none',
		}}
	>
		<div
			style={{
				position: 'absolute',
				left: 90 + drift,
				bottom: 84,
				width: 650,
				height: 260,
				background:
					'radial-gradient(ellipse at 24% 70%, rgba(167,157,143,.26), transparent 67%), radial-gradient(ellipse at 58% 78%, rgba(145,142,135,.22), transparent 64%), radial-gradient(ellipse at 82% 65%, rgba(164,156,144,.2), transparent 64%)',
				filter: 'blur(18px)',
			}}
		/>
	</div>
);

export const SC18: React.FC = () => {
	const frame = useCurrentFrame();
	const hideText = getInputProps().sc18HideText === true;
	const introFlash = 0.85 * (1 - progress(frame, 6, 24));
	const cardOne = hideText
		? 0
		: progress(frame, 120, 140) * (1 - progress(frame, 210, 226));
	const cardTwo = hideText
		? 0
		: progress(frame, 990, 1012) * (1 - progress(frame, 1110, 1126));

	let image = CHARGE;
	let crop = O1;
	let brightness = 1;
	let extraSmoke = 0;
	let worldOpacity = 1;
	let transitionSmoke = 0;

	if (frame < 210) {
		crop = frame < 60 ? O1 : cropBetween(frame, 60, 180, O1, FULL);
	} else if (frame < 300) {
		crop = cropBetween(frame, 210, 290, FULL, O_MG);
	} else if (frame < 540) {
		image = MACHINE_GUN;
		crop =
			frame < 400 ? M_CLOSE : cropBetween(frame, 400, 480, M_CLOSE, M_WIDE);
	} else if (frame < 800) {
		if (frame < 600 || (frame >= 660 && frame < 700)) {
			image = CHARGE;
			crop = FULL;
		} else {
			image = MACHINE_GUN;
			crop = M_WIDE;
		}
		brightness =
			frame < 600 ? 0.9 : frame < 660 ? 0.85 : frame < 700 ? 0.75 : 0.65;
		extraSmoke =
			frame < 600 ? 0.18 : frame < 660 ? 0.22 : frame < 700 ? 0.32 : 0.42;
	} else if (frame < 820) {
		image = frame < 810 ? MACHINE_GUN : VERDUN;
		crop = frame < 810 ? M_WIDE : V_SIGN;
		worldOpacity =
			frame < 810 ? 1 - progress(frame, 800, 810) : progress(frame, 810, 820);
		brightness = frame < 810 ? 0.65 : 1;
		transitionSmoke = Math.sin(progress(frame, 800, 820) * Math.PI) * 0.45;
	} else if (frame < 980) {
		image = VERDUN;
		crop = frame < 860 ? V_SIGN : cropBetween(frame, 860, 950, V_SIGN, V_WIDE);
	} else {
		image = VERDUN;
		crop = cropBetween(frame, 980, 1010, V_WIDE, V_RIGHT);
	}

	const pushIn =
		frame >= 24 && frame < 60
			? 1 + 0.02 * progress(frame, 24, 60)
			: frame >= 540 && frame < 600
				? 1 + 0.02 * progress(frame, 540, 600)
				: 1;
	const pulseOn = frame % 6 < 3 ? 0.5 : 0.08;
	const distantFlicker = frame >= 210 && frame < 300 ? pulseOn : 0;
	const closeFlicker =
		(frame >= 300 && frame < 420) || (frame >= 450 && frame < 500)
			? frame % 6 < 3
				? 0.95
				: 0.015
			: 0;
	const shotBrightness =
		closeFlicker > 0 && closeFlicker < 0.5 ? brightness * 0.72 : brightness;
	const flashBloom =
		frame >= 290 && frame < 300
			? 0.8 * Math.sin(progress(frame, 290, 300) * Math.PI)
			: 0;
	const recoil =
		(frame >= 360 && frame < 420) ||
		(frame >= 450 && frame < 500) ||
		(frame >= 290 && frame < 300)
			? Math.sin(frame * 2.4) * 2
			: 0;
	const hazeProgress = progress(frame, 1040, 1170);
	const montageDark = frame >= 540 && frame < 800 ? 1 - brightness : 0;
	let glowPositions: Array<{x: number; y: number; size?: number}> = [];
	if (frame >= 210 && frame < 300) {
		const amount = progress(frame, 210, 290);
		const sourceCrop = cropBetween(210 + amount * 80, 210, 290, FULL, O_MG);
		const imageScale = Math.max(
			WIDTH / sourceCrop.width,
			HEIGHT / sourceCrop.height,
		);
		glowPositions = [
			{
				x: (1300 - sourceCrop.x) * imageScale,
				y: (400 - sourceCrop.y) * imageScale,
			},
			{
				x: (1520 - sourceCrop.x) * imageScale,
				y: (385 - sourceCrop.y) * imageScale,
			},
		];
	} else if (frame >= 300 && frame < 500) {
		const sourceCrop =
			frame < 400 ? M_CLOSE : cropBetween(frame, 400, 480, M_CLOSE, M_WIDE);
		const imageScale = Math.max(
			WIDTH / sourceCrop.width,
			HEIGHT / sourceCrop.height,
		);
		glowPositions = [
			{
				x: (800 - sourceCrop.x) * imageScale,
				y: (405 - sourceCrop.y) * imageScale,
			},
		];
	}

	return (
		<AbsoluteFill style={{backgroundColor: '#211f1d', overflow: 'hidden'}}>
			<SceneWorld
				image={image}
				crop={crop}
				opacity={worldOpacity}
				brightness={shotBrightness}
				scale={pushIn}
				x={recoil}
				y={-recoil / 2}
			/>

			{frame >= 210 && frame < 300 ? (
				<>
					{glowPositions.map((point, index) => (
						<MuzzleGlow
							key={index}
							{...point}
							opacity={distantFlicker * (index === 0 ? 0.75 : 0.5)}
							size={180}
						/>
					))}
					{flashBloom > 0 ? (
						<MuzzleGlow x={1104} y={612} opacity={flashBloom} size={520} />
					) : null}
				</>
			) : null}

			{closeFlicker > 0 && frame >= 300 && frame < 500
				? glowPositions.map((point, index) => (
							<MuzzleGlow
								key={index}
								{...point}
								opacity={closeFlicker}
								size={560}
							/>
					))
				: null}

			{frame >= 360 && frame < 800 ? (
				<Smoke
					opacity={frame < 540 ? 0.42 : extraSmoke}
					drift={interpolate(frame, [360, 800], [40, -70], CLAMP)}
				/>
			) : null}

			{montageDark > 0 ? (
				<div
					style={{
						position: 'absolute',
						inset: 0,
						background: 'rgba(16,18,20,.24)',
						opacity: montageDark,
						pointerEvents: 'none',
					}}
				/>
			) : null}

			{transitionSmoke > 0 ? (
				<div
					style={{
						position: 'absolute',
						inset: 0,
						background:
							'radial-gradient(ellipse at 70% 54%, rgba(179,169,151,.36), transparent 62%), radial-gradient(ellipse at 30% 74%, rgba(120,119,111,.34), transparent 58%)',
						filter: 'blur(20px)',
						opacity: transitionSmoke,
						pointerEvents: 'none',
					}}
				/>
			) : null}

			{frame < 6 ? (
				<Img
					alt=""
					src={staticFile(SC17_EXIT_FRAME)}
					style={{position: 'absolute', inset: 0, width: WIDTH, height: HEIGHT}}
				/>
			) : frame < 24 && introFlash > 0 ? (
				<div
					style={{
						position: 'absolute',
						inset: 0,
						backgroundColor: '#fff2dd',
						opacity: introFlash,
						pointerEvents: 'none',
					}}
				/>
			) : null}

			{frame >= 820 && frame < 1040 ? (
				<div
					style={{
						position: 'absolute',
						inset: 0,
						background:
							'linear-gradient(180deg, rgba(65,66,61,.08), transparent 45%, rgba(52,53,47,.12))',
						pointerEvents: 'none',
					}}
				/>
			) : null}

			{frame >= 1040 ? (
				<div
					style={{
						position: 'absolute',
						inset: 0,
						opacity: 0.45 * hazeProgress,
						pointerEvents: 'none',
					}}
				>
					<div
						style={{
							position: 'absolute',
							left: `${100 - 45 * hazeProgress}%`,
							right: -12,
							top: 760,
							bottom: -40,
							borderRadius: '58% 0 0 0',
							background:
								'linear-gradient(180deg, rgba(156,154,110,0) 0%, rgba(156,154,110,.32) 34%, rgba(156,154,110,.95) 100%), linear-gradient(90deg, rgba(156,154,110,0) 0%, rgba(156,154,110,.95) 100%)',
							filter: 'blur(16px)',
						}}
					/>
				</div>
			) : null}

			{!hideText ? (
				<>
					<Card
						lines={['OVER THE TOP']}
						opacity={cardOne}
						side="center"
						top={44}
						fontSize={48}
					/>
					{frame >= 980 ? (
						<Card
							lines={['OLD TACTICS.', 'MODERN FIREPOWER.']}
							opacity={cardTwo}
							side="right"
							top={40}
							fontSize={43}
						/>
					) : null}
				</>
			) : null}
		</AbsoluteFill>
	);
};
