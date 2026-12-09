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

export const SC20: React.FC = () => {
	const frame = useCurrentFrame();
	const hideText = getInputProps().sc20HideText === true;

	const bridgeOpacity = frame < 15 ? 1 : 0;
	const plateOpacity = frame < 15 ? 0 : 1;
	const cameraScale = interpolate(
		frame,
		[45, 585, 690, 760, 855, 1019],
			[1.04, 1.04, 1.075, 1.075, 1.04, 1.18],
			{...clamp, easing: Easing.inOut(Easing.quad)},
	);
	const cameraLift = interpolate(frame, [855, 1019], [0, 78], {
		...clamp,
		easing: Easing.inOut(Easing.quad),
	});
	const tankLeft = interpolate(
		frame,
		[38, 195, 375, 585, 630, 690, 735, 855, 1019],
		[1550, 1110, 660, 430, 396, 370, 370, 300, 300],
		{...clamp, easing: Easing.inOut(Easing.quad)},
	);
	const tankWidth = interpolate(
		frame,
		[38, 195, 375, 585, 735, 855, 1019],
		[210, 720, 950, 1030, 1020, 880, 620],
		clamp,
	);
	const tankBottom = interpolate(
		frame,
		[38, 195, 375, 585, 735, 855, 1019],
		[550, 220, 78, 70, 70, 75, 80],
		clamp,
	);
	const tankOpacity =
		frame < 15 ? 0 : interpolate(frame, [15, 855, 990], [1, 1, 0], clamp);
	const vibration =
		frame >= 195 && frame < 855 ? Math.sin(frame * 0.21) * 1.3 : 0;
	const stallJolt = interpolate(
		frame,
		[735, 744, 752, 766],
		[0, 11, -5, 0],
		clamp,
	);
	const markIOpacity = interpolate(
		frame,
		[105, 126, 342, 375],
		[0, 1, 1, 0],
		clamp,
	);
	const slowTitleOpacity = interpolate(
		frame,
		[675, 699, 825, 852],
		[0, 1, 1, 0],
		clamp,
	);
	const armorHitOne = interpolate(
		frame,
		[598, 603, 607, 611],
		[0, 1, 0.2, 0],
		clamp,
	);
	const armorHitTwo = interpolate(
		frame,
		[657, 662, 666, 670],
		[0, 1, 0.2, 0],
		clamp,
	);
	const planeOpacity = interpolate(
		frame,
		[855, 890, 1010, 1019],
		[0, 0.72, 0.72, 0.72],
		clamp,
	);
	const planeLeft = interpolate(
		frame,
		[855, 890, 1019],
		[-450, -260, 950],
		clamp,
	);
	const planeTop = interpolate(frame, [855, 1019], [180, 145], clamp);

	return (
		<AbsoluteFill style={{backgroundColor: '#242526', overflow: 'hidden'}}>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					transform: `translateY(${cameraLift}px) scale(${cameraScale})`,
					transformOrigin: 'center bottom',
					overflow: 'hidden',
				}}
			>
				<Img
					alt=""
					src={asset('bg_tank_battlefield.png')}
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
						objectFit: 'cover',
						opacity: plateOpacity,
					}}
				/>
				<div
					style={{
						position: 'absolute',
						left: tankLeft,
						bottom: tankBottom,
						width: tankWidth,
						height: tankWidth * 0.5,
						opacity: tankOpacity,
						translate: `0 ${vibration + stallJolt}px`,
					}}
				>
					<div
						style={{
							position: 'absolute',
							left: '15%',
							bottom: -11,
							width: '72%',
							height: 22,
							borderRadius: '50%',
							background:
								'radial-gradient(ellipse, rgba(9,8,6,.65) 0%, rgba(9,8,6,.28) 52%, transparent 78%)',
						}}
					/>
					<Img
						alt=""
						src={asset('wwi_mark_i_tank_cutout.png')}
						style={{
							position: 'absolute',
							inset: 0,
							width: '100%',
							height: '100%',
							objectFit: 'contain',
							transform: 'scaleX(-1)',
						}}
					/>
					{armorHitOne > 0 ? (
						<div
							style={{
								position: 'absolute',
								left: '57%',
								top: '43%',
								width: 42,
								height: 5,
								rotate: '-18deg',
								backgroundColor: '#f5d38a',
								boxShadow: '0 0 15px 5px rgba(244,191,94,.8)',
								opacity: armorHitOne,
							}}
						/>
					) : null}
					{armorHitTwo > 0 ? (
						<div
							style={{
								position: 'absolute',
								left: '69%',
								top: '51%',
								width: 34,
								height: 5,
								rotate: '21deg',
								backgroundColor: '#f5d38a',
								boxShadow: '0 0 14px 5px rgba(244,191,94,.76)',
								opacity: armorHitTwo,
							}}
						/>
					) : null}
				</div>
			</div>
			<div style={{position: 'absolute', inset: 0, opacity: bridgeOpacity}}>
				<Img
					alt=""
					src={staticFile('qa/SC20/continuity/SC19_final_last_frame.png')}
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
						objectFit: 'fill',
					}}
				/>
			</div>

			{!hideText ? (
				<>
					<div
						style={{
							position: 'absolute',
							left: 76,
							top: 66,
							padding: '15px 25px',
							backgroundColor: 'rgba(15, 21, 25, .82)',
							borderLeft: '6px solid #b49a6a',
							color: '#f4ead7',
							fontFamily: 'Georgia, serif',
							fontSize: 55,
							fontWeight: 700,
							letterSpacing: 1,
							textShadow: '0 3px 10px rgba(0,0,0,.55)',
							opacity: markIOpacity,
							translate: `0 ${(1 - markIOpacity) * 12}px`,
						}}
					>
						MARK I
					</div>
					<div
						style={{
							position: 'absolute',
							left: 76,
							top: 66,
							padding: '15px 25px',
							backgroundColor: 'rgba(15, 21, 25, .84)',
							borderLeft: '6px solid #b49a6a',
							color: '#f4ead7',
							fontFamily: 'Georgia, serif',
							fontSize: 43,
							fontWeight: 700,
							letterSpacing: 0.5,
							textShadow: '0 3px 10px rgba(0,0,0,.55)',
							opacity: slowTitleOpacity,
							translate: `0 ${(1 - slowTitleOpacity) * 12}px`,
						}}
					>
						ARMORED. SLOW. TERRIFYING.
					</div>
				</>
			) : null}

			<Img
				alt=""
				src={asset('wwi_rfc_be2c_biplane_cutout.png')}
				style={{
					position: 'absolute',
					left: planeLeft,
					top: planeTop,
					width: 330,
					height: 'auto',
					filter: 'brightness(0)',
					opacity: planeOpacity,
				}}
			/>
		</AbsoluteFill>
	);
};
