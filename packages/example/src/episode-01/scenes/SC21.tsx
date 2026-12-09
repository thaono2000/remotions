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

const clamp = {
	extrapolateLeft: 'clamp',
	extrapolateRight: 'clamp',
} as const;

const asset = (name: string) => staticFile(`assets/${name}`);

const textStates = [
	{from: 48, to: 166, text: 'WAR TAKES TO THE SKY'},
	{from: 186, to: 324, text: 'SOME PILOTS EVEN WAVED.'},
	{from: 345, to: 470, text: 'THEN CAME THE GUNS.'},
	{from: 710, to: 974, text: 'NEW WEAPONS. SAME DEADLOCK.'},
	{from: 1005, to: 1140, text: 'UNTIL 1917...'},
];

export const SC21: React.FC = () => {
	const frame = useCurrentFrame();
	const hideText = getInputProps().sc21HideText === true;
	const continuityOpacity = interpolate(frame, [0, 10, 40], [1, 1, 0], clamp);

	const earlyAOpacity = interpolate(
		frame,
		[40, 56, 292, 326],
		[0, 1, 1, 0],
		clamp,
	);
	const earlyBOpacity = interpolate(
		frame,
		[66, 94, 292, 326],
		[0, 1, 1, 0],
		clamp,
	);
	const earlyAX = interpolate(
		frame,
		[40, 179, 292, 326],
		[1180, 1320, 1500, 2100],
		clamp,
	);
	const earlyAY = interpolate(
		frame,
		[40, 179, 292, 326],
		[220, 230, 200, 170],
		clamp,
	);
	const earlyAWidth = interpolate(
		frame,
		[40, 179, 292, 326],
		[390, 420, 450, 420],
		clamp,
	);
	const earlyBX = interpolate(
		frame,
		[66, 160, 250, 326],
		[1990, 1060, 520, -440],
		clamp,
	);
	const earlyBY = interpolate(
		frame,
		[66, 160, 250, 326],
		[430, 390, 330, 280],
		clamp,
	);
	const earlyARotation = interpolate(
		frame,
		[178, 205, 232, 264, 292],
		[0, -1, 0.8, 0, 0],
		clamp,
	);
	const earlyBRotation = interpolate(
		frame,
		[178, 210, 239, 266, 292],
		[0, 0.8, -1, 0, 0],
		clamp,
	);

	const combatBOpacity = interpolate(
		frame,
		[330, 348, 670, 692],
		[0, 1, 1, 0],
		clamp,
	);
	const combatGOpacity = interpolate(
		frame,
		[330, 348, 670, 692],
		[0, 1, 1, 0],
		clamp,
	);
	const combatBX = interpolate(
		frame,
		[330, 420, 480, 530, 580, 630, 690],
		[-460, 340, 560, 870, 1220, 1480, 1620],
		{
			...clamp,
			easing: Easing.inOut(Easing.quad),
		},
	);
	const combatBWidth = interpolate(
		frame,
		[330, 420, 480, 530, 580, 630, 690],
		[360, 420, 500, 590, 650, 560, 430],
		clamp,
	);
	const combatBY = interpolate(
		frame,
		[330, 420, 480, 530, 580, 630, 690],
		[470, 460, 420, 300, 220, 260, 330],
		clamp,
	);
	const combatBRotation = interpolate(
		frame,
		[330, 420, 480, 530, 580, 630, 690],
		[0, 0, -1, -1.5, -0.5, 0.8, 0],
		clamp,
	);
	const combatGx = interpolate(
		frame,
		[330, 420, 480, 530, 580, 630, 690],
		[2110, 1450, 1300, 1060, 870, 650, 520],
		{
			...clamp,
			easing: Easing.inOut(Easing.quad),
		},
	);
	const combatGWidth = interpolate(
		frame,
		[330, 420, 480, 530, 580, 630, 690],
		[340, 400, 490, 570, 630, 550, 420],
		clamp,
	);
	const combatGy = interpolate(
		frame,
		[330, 420, 480, 530, 580, 630, 690],
		[230, 270, 520, 620, 560, 430, 340],
		clamp,
	);
	const combatGRotation = interpolate(
		frame,
		[330, 420, 480, 530, 580, 630, 690],
		[0, 0, 0, 0.8, 1.2, 0.5, 0],
		clamp,
	);
	const skyReframeX = interpolate(frame, [330, 510, 690], [0, -24, -44], clamp);
	const muzzleFlashOpacity = interpolate(
		frame,
		[536, 539, 543, 547],
		[0, 1, 0.55, 0],
		clamp,
	);

	const skyOpacity = interpolate(frame, [0, 1, 681, 704], [1, 1, 1, 0], clamp);
	const montageOpacity = interpolate(
		frame,
		[690, 706, 840, 858],
		[0, 1, 1, 0],
		clamp,
	);
	const mapOpacity = interpolate(frame, [840, 862], [0, 1], clamp);
	const mapScale = interpolate(frame, [840, 990, 1140], [1, 1.02, 1.12], {
		...clamp,
		easing: Easing.inOut(Easing.quad),
	});
	const mapX = interpolate(frame, [840, 990, 1140], [0, 18, 130], clamp);

	const activeText = textStates.find(
		(state) => frame >= state.from && frame < state.to,
	);
	const textOpacity = activeText
		? activeText.text === 'UNTIL 1917...'
			? interpolate(
					frame,
					[activeText.from, activeText.from + 16],
					[0, 1],
					clamp,
				)
			: interpolate(
					frame,
					[
						activeText.from,
						activeText.from + 16,
						activeText.to - 14,
						activeText.to,
					],
					[0, 1, 1, 0],
					clamp,
				)
		: 0;

	const renderPlane = (
		name: string,
		left: number,
		top: number,
		width: number,
		rotation: number,
		opacity: number,
		flip = 1,
		zIndex = 2,
	) => (
		<Img
			alt=""
			src={asset(name)}
			style={{
				position: 'absolute',
				left,
				top,
				width,
				height: 'auto',
				objectFit: 'contain',
				transform: `translate(-50%, -50%) rotate(${rotation}deg) scaleX(${flip})`,
				transformOrigin: 'center center',
				opacity,
				zIndex,
			}}
		/>
	);

	return (
		<AbsoluteFill style={{backgroundColor: '#1c2b3b', overflow: 'hidden'}}>
			{frame < 705 ? (
				<Img
					alt=""
					src={asset('bg_wwi_empty_sky_1916.png')}
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
						objectFit: 'cover',
						opacity: skyOpacity,
						transform: `translateX(${skyReframeX}px) scale(1.05)`,
						transformOrigin: 'center center',
					}}
				/>
			) : null}

			{frame < 41 ? (
				<Img
					alt=""
					src={staticFile('qa/SC21/continuity/SC20_exact_last_frame.png')}
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
						objectFit: 'cover',
						opacity: continuityOpacity,
						zIndex: 1,
					}}
				/>
			) : null}

			{frame >= 40 && frame < 326 ? (
				<>
					{renderPlane(
						'wwi_rfc_be2c_biplane_cutout.png',
						earlyAX,
						earlyAY,
						earlyAWidth,
						earlyARotation,
						earlyAOpacity,
						1,
					)}
					{renderPlane(
						'wwi_rfc_be2c_biplane_cutout.png',
						earlyBX,
						earlyBY,
						370,
						earlyBRotation,
						earlyBOpacity,
						-1,
						1,
					)}
				</>
			) : null}

			{frame >= 330 && frame < 692 ? (
				<>
					{renderPlane(
						'wwi_german_albatros_biplane_cutout.png',
						combatGx,
						combatGy,
						combatGWidth,
						combatGRotation,
						combatGOpacity,
						1,
						2,
					)}
					{renderPlane(
						'wwi_rfc_be2c_biplane_cutout.png',
						combatBX,
						combatBY,
							combatBWidth,
						combatBRotation,
						combatBOpacity,
						1,
						3,
					)}
					<div
						style={{
							position: 'absolute',
							left: combatGx - 140,
							top: combatGy - 22,
							width: 25,
							height: 18,
							borderRadius: '50%',
							background:
								'radial-gradient(ellipse, rgba(255,246,177,.95) 0%, rgba(255,151,47,.82) 30%, rgba(255,103,25,0) 78%)',
							opacity: muzzleFlashOpacity,
							zIndex: 4,
						}}
					/>
				</>
			) : null}

			{frame >= 690 && frame < 858 ? (
				<Img
					alt=""
					src={asset('scene_p6_04_modern_weapons_vs_old_tactics.png')}
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
						objectFit: 'cover',
						opacity: montageOpacity,
					}}
				/>
			) : null}

			{frame >= 840 ? (
				<Img
					alt=""
					src={asset('bg_euro_map_new.png')}
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
						objectFit: 'cover',
						opacity: mapOpacity,
						transform: `translateX(${mapX}px) scale(${mapScale})`,
						transformOrigin: 'center center',
					}}
				/>
			) : null}

			{!hideText && activeText ? (
				<div
					style={{
						position: 'absolute',
						left: 72,
						top: 64,
						maxWidth: 1500,
						padding: '17px 26px',
						backgroundColor: 'rgba(13, 21, 28, 0.78)',
						borderLeft: '7px solid #c9a568',
						color: '#f5eddd',
						fontFamily: 'Georgia, serif',
						fontSize:
							activeText.text === 'NEW WEAPONS. SAME DEADLOCK.' ? 54 : 58,
						fontWeight: 700,
						letterSpacing: 1.1,
						lineHeight: 1.12,
						textShadow: '0 3px 10px rgba(0,0,0,.45)',
						opacity: textOpacity,
						translate: `0 ${(1 - textOpacity) * 14}px`,
						zIndex: 10,
					}}
				>
					{activeText.text}
				</div>
			) : null}
		</AbsoluteFill>
	);
};
