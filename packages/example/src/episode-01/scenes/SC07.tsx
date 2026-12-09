import React from 'react';
import {
	AbsoluteFill,
	getInputProps,
	Img,
	interpolate,
	staticFile,
	useCurrentFrame,
} from 'remotion';
import {
	PlateBackground,
	SC07WrongTurnShot,
	StoppedCarOnPlate,
	WRONG_TURN_END,
	WRONG_TURN_START,
} from './SC07WrongTurn';

const clamp = {
	extrapolateLeft: 'clamp' as const,
	extrapolateRight: 'clamp' as const,
};
const asset = (name: string) => staticFile(`assets/${name}`);

export const SC07: React.FC = () => {
	const frame = useCurrentFrame();
	const worldOpacity = interpolate(frame, [720, 750], [1, 0], clamp);
	const streetOpacity = interpolate(
		frame,
		[75, 105, 210, 225],
		[0, 1, 1, 0],
		clamp,
	);
	const cameraScale = 1;
	const initialCarX = interpolate(
		frame,
		[0, 90, 195, 255, 315, 360, 390, 405, 630, 660, 780],
		[450, 510, 600, 710, 780, 780, 720, 720, 720, 710, 710],
		clamp,
	);
	const carX = frame < WRONG_TURN_START ? initialCarX : 620;
	const initialCarScale = interpolate(
		frame,
		[0, 90, 195, 255, 315, 390, 405, 630, 660, 780],
		[0.78, 0.76, 0.73, 0.82, 0.84, 0.84, 0.84, 0.82, 0.82, 0.82],
		clamp,
	);
	const carScale = frame < WRONG_TURN_START ? initialCarScale : 0.82;
	const initialCarBottom = interpolate(
		frame,
		[0, 90, 195, 255, 315, 390, 405, 630, 660, 780],
		[50, 48, 60, 45, 42, 58, 80, 80, 80, 80],
		clamp,
	);
	const carBottom = frame < WRONG_TURN_START ? initialCarBottom : 80;
	const carPose =
		frame < WRONG_TURN_START
			? 'canonical'
			: frame < 555
				? 'driver-reaction'
				: frame < 590
					? 'first-flinch'
					: 'aftermath';
	const carAsset =
		carPose === 'canonical'
			? 'sc06_motorcade_cutout_v2.png'
			: carPose === 'driver-reaction'
				? 'sc07_motorcade_driver_reaction_v2.png'
				: carPose === 'first-flinch'
					? 'sc07_motorcade_first_flinch_v2.png'
					: 'sc07_motorcade_aftermath_v2.png';
	const wheelConfig = [
		{cx: 157, cy: 438, radius: 42, axleRadius: 58},
		{cx: 718, cy: 512, radius: 54, axleRadius: 76},
	];
	const carImageWidth = 1672;
	const carImageHeight = 941;
	const wheelDistance =
		carPose === 'canonical' ? 497 + carX - 450 : Math.max(0, carX - 380);
	const carJolt =
		(frame >= 551 && frame <= 553) || (frame >= 576 && frame <= 578) ? -3 : 0;
	const principLeft = interpolate(
		frame,
		[420, 480, 630],
		[70, 300, 300],
		clamp,
	);
	const principOpacity = interpolate(
		frame,
		[420, 438, 630, 650],
		[0, 1, 1, 0],
		clamp,
	);
	const principPose =
		frame < 540
			? 'idle'
			: frame < 550
				? 'aim'
				: frame < 554
					? 'fire'
					: frame < 562
						? 'recoil'
						: frame < 575
							? 'aim'
							: frame < 579
								? 'fire'
								: frame < 587
									? 'recoil'
									: 'aim';
	const principNameOpacity = interpolate(
		frame,
		[438, 450, 548, 560],
		[0, 1, 1, 0],
		clamp,
	);
	const shotFlashOne = interpolate(
		frame,
		[550, 551, 554, 556],
		[0, 0.78, 0.78, 0],
		clamp,
	);
	const shotFlashTwo = interpolate(
		frame,
		[575, 576, 579, 581],
		[0, 0.78, 0.78, 0],
		clamp,
	);
	const aftermathHeadlineOpacity = interpolate(
		frame,
		[650, 660, 705, 715],
		[0, 1, 1, 0],
		clamp,
	);
	// Diagnostic only: `--props='{"sc07HideHeadlines":true}'` hides captions.
	const hideHeadlines = getInputProps().sc07HideHeadlines === true;
	const finalCardOpacity = interpolate(frame, [720, 750], [0, 1], clamp);
	const heading =
		frame < 24
			? ''
			: frame < 90
				? 'SARAJEVO  •  28 JUNE 1914'
				: frame < 180
					? 'AN ATTACK HAD ALREADY FAILED.'
					: frame < 225
						? 'THE ROUTE CHANGED.'
						: frame < 420
							? 'A WRONG TURN.'
							: frame < 540
								? ''
								: frame < 630
									? 'TWO SHOTS.'
									: frame < 780
										? 'FRANZ FERDINAND AND SOPHIE WERE MORTALLY WOUNDED.'
										: frame < 900
											? 'ONE ASSASSINATION. A EUROPEAN CRISIS.'
											: 'NEXT: THE JULY CRISIS';
	const support =
		frame >= 90 && frame < 180
			? 'The Archduke chose to visit people wounded in the earlier attack.'
			: frame >= 225 && frame < 420
				? frame < 375
					? 'The driver took the wrong street.'
					: 'The car stopped. The driver reacts.'
				: frame >= 780 && frame < 900
					? 'Diplomatic escalation unfolded over the weeks that followed.'
					: '';
	const headingStart =
		frame < 90
			? 24
			: frame < 180
				? 90
				: frame < 225
					? 180
					: frame < 420
						? 225
						: frame < 540
							? 438
							: frame < 630
								? 540
								: frame < 780
									? 630
									: frame < 900
										? 780
										: 900;
	const headingEnd =
		frame < 90
			? 90
			: frame < 180
				? 180
				: frame < 225
					? 225
					: frame < 420
						? 420
						: frame < 540
							? 540
							: frame < 630
								? 630
								: frame < 780
									? 780
									: frame < 900
										? 900
										: 990;
	const headingOpacity =
		frame >= 630 && frame < 780
			? aftermathHeadlineOpacity
			: frame >= 900
				? interpolate(frame, [900, 910], [0, 1], clamp)
				: interpolate(
						frame,
						[headingStart, headingStart + 10, headingEnd - 10, headingEnd],
						[0, 1, 1, 0],
						clamp,
					);
	const supportStart =
		frame < 180 ? 90 : frame < 375 ? 225 : frame < 420 ? 375 : 780;
	const supportEnd =
		frame < 180 ? 180 : frame < 375 ? 370 : frame < 420 ? 420 : 900;

	return (
		<AbsoluteFill style={{backgroundColor: '#17232b', overflow: 'hidden'}}>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					scale: cameraScale,
					transformOrigin: frame >= 252 && frame < 420 ? '70% 68%' : '79% 78%',
					opacity: worldOpacity,
				}}
			>
				<Img
					src={asset('bg_sarajevo_cafe_corner.png')}
					alt=""
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
						objectFit: 'cover',
						opacity: interpolate(frame, [75, 105], [1, 0], clamp),
					}}
				/>
				{frame >= 75 ? (
					<Img
						src={asset('bg_sarajevo_street_wide.png')}
						alt=""
						style={{
							position: 'absolute',
							inset: 0,
							width: '100%',
							height: '100%',
							objectFit: 'cover',
							opacity: streetOpacity,
						}}
					/>
				) : null}
				{frame >= WRONG_TURN_START && frame < WRONG_TURN_END ? (
					<SC07WrongTurnShot frame={frame} />
				) : null}
				{/* Princip beat continues on the wrong-turn plate (Schiller's delicatessen corner). */}
				{frame >= WRONG_TURN_END ? <PlateBackground /> : null}
				{frame >= WRONG_TURN_END && frame < 780 ? (
					// carJolt is a bottom offset; the plate car takes a top offset.
					<StoppedCarOnPlate src={carAsset} jolt={-carJolt} />
				) : null}
				{frame < WRONG_TURN_START ? (
					<>
						<div
							style={{
								position: 'absolute',
								left: carX + 85 * carScale,
								bottom: carBottom - 7,
								width: 940 * carScale,
								height: 40,
								borderRadius: '50%',
								background:
									'radial-gradient(ellipse, rgba(10,12,15,.5), transparent 72%)',
							}}
						/>
						<div
							style={{
								position: 'absolute',
								left: carX,
								bottom: carBottom + carJolt,
								width: 1050 * carScale,
								height: (1050 * carImageHeight * carScale) / carImageWidth,
							}}
						>
							<Img
								src={asset(carAsset)}
								alt=""
								style={{width: '100%', height: '100%', position: 'absolute'}}
							/>
							{carPose === 'canonical'
								? wheelConfig.map(({cx, cy, radius, axleRadius}) => (
										<Img
											key={cx}
											src={asset(carAsset)}
											alt=""
											style={{
												position: 'absolute',
												width: '100%',
												height: '100%',
												clipPath: `circle(${radius * carScale}px at ${cx * carScale}px ${cy * carScale}px)`,
												transformOrigin: `${cx * carScale}px ${cy * carScale}px`,
												transform: `rotate(${(wheelDistance / (axleRadius * carScale)) * (180 / Math.PI)}deg)`,
											}}
										/>
									))
								: null}
						</div>
					</>
				) : null}
				{frame >= 420 && frame < 780 ? (
					<>
						<div
							style={{
								position: 'absolute',
								left: principLeft + 62,
								bottom: 27,
								width: 280,
								height: 34,
								borderRadius: '50%',
								background:
									'radial-gradient(ellipse, rgba(12,14,16,.45), transparent 72%)',
								opacity: principOpacity,
							}}
						/>
						<Img
							src={asset(
								principPose === 'fire'
									? 'sc07_princip_firing_pose_v1.png'
									: principPose === 'aim'
										? 'sc07_princip_aim_v2.png'
										: principPose === 'recoil'
											? 'sc07_princip_recoil_v2.png'
											: 'brooding_1910s_balkan_young_man.png',
							)}
							alt=""
							style={{
								position: 'absolute',
								left: principLeft,
								bottom: 38,
								width: 442,
								height: 590,
								objectFit: 'contain',
								opacity: principOpacity,
							}}
						/>
						<div
							style={{
								position: 'absolute',
								left: 265,
								top: 402,
								padding: '10px 18px',
								backgroundColor: 'rgba(15, 21, 25, 0.82)',
								borderLeft: '5px solid #c9a568',
								color: '#f2ead8',
								fontFamily: 'Georgia, serif',
								fontSize: 30,
								fontWeight: 700,
								letterSpacing: 1,
								opacity: principNameOpacity,
							}}
						>
							GAVRILO PRINCIP
						</div>
					</>
				) : null}
				{frame >= 550 && frame <= 580 ? (
					<>
						<div
							style={{
								position: 'absolute',
								left: principLeft + 392,
								top: 558,
								width: 72,
								height: 38,
								borderRadius: '50%',
								background:
									'radial-gradient(ellipse, rgba(255,235,180,.95), rgba(229,141,63,.45) 40%, transparent 74%)',
								opacity: shotFlashOne + shotFlashTwo,
							}}
						/>
					</>
				) : null}
			</div>
			{frame >= 720 ? (
				<>
					<Img
						src={asset('bg_euro_map_v13.png')}
						alt=""
						style={{
							position: 'absolute',
							inset: 0,
							width: '100%',
							height: '100%',
							objectFit: 'cover',
							opacity: finalCardOpacity,
						}}
					/>
					<div
						style={{
							position: 'absolute',
							inset: 0,
							background:
								'linear-gradient(90deg, rgba(12,22,30,.78), rgba(12,22,30,.38) 58%, rgba(12,22,30,.18))',
							opacity: finalCardOpacity,
						}}
					/>
				</>
			) : null}
			{frame === 0 ? (
				<Img
					src={staticFile('qa/SC06_v3/SC06_exact_final_for_SC07.png')}
					alt=""
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
					}}
				/>
			) : null}
			<div
				style={{
					position: 'absolute',
					inset: 0,
					backgroundColor: 'rgba(5, 10, 15, 0.20)',
					opacity:
						interpolate(frame, [525, 630], [0, 0.34], clamp) * worldOpacity,
				}}
			/>
			{heading && !hideHeadlines ? (
				<div
					style={{
						position: 'absolute',
						left: frame >= 780 ? 170 : 120,
						top: frame >= 780 ? 270 : 62,
						maxWidth: frame >= 780 ? 1050 : 1680,
						padding: '18px 26px',
						backgroundColor:
							frame >= 780
								? 'rgba(13, 21, 28, 0.76)'
								: 'rgba(13, 21, 28, 0.74)',
						borderLeft: '7px solid #c9a568',
						color: '#f5eddd',
						fontFamily: 'Georgia, serif',
						fontSize: frame >= 630 && frame < 780 ? 44 : 54,
						fontWeight: 700,
						letterSpacing: 1.2,
						lineHeight: 1.12,
						textShadow: '0 3px 10px rgba(0,0,0,.45)',
						opacity: headingOpacity,
					}}
				>
					{heading}
				</div>
			) : null}
			{support && !hideHeadlines ? (
				<div
					style={{
						position: 'absolute',
						left: frame >= 780 ? 170 : 120,
						top: frame >= 780 ? 410 : 148,
						maxWidth: frame >= 780 ? 980 : 1450,
						padding: '10px 20px',
						backgroundColor: 'rgba(13, 21, 28, 0.7)',
						color: '#eee5d3',
						fontFamily: 'Georgia, serif',
						fontSize: 30,
						lineHeight: 1.3,
						textShadow: '0 2px 8px rgba(0,0,0,.4)',
						opacity: interpolate(
							frame,
							[supportStart, supportStart + 10, supportEnd - 10, supportEnd],
							[0, 1, 1, 0],
							clamp,
						),
					}}
				>
					{support}
				</div>
			) : null}
			{frame >= 900 ? (
				<div
					style={{
						position: 'absolute',
						left: 170,
						top: 410,
						padding: '10px 20px',
						backgroundColor: 'rgba(13, 21, 28, 0.7)',
						color: '#eee5d3',
						fontFamily: 'Georgia, serif',
						fontSize: 32,
						letterSpacing: 1,
						opacity: headingOpacity,
					}}
				>
					A diplomatic crisis followed in the weeks after the assassination.
				</div>
			) : null}
		</AbsoluteFill>
	);
};
