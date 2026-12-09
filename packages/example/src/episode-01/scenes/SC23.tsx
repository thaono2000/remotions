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

const DURATION = 1136;
const clamp = {
	extrapolateLeft: 'clamp',
	extrapolateRight: 'clamp',
} as const;

const asset = (name: string) => staticFile(`assets/${name}`);

export const SC23: React.FC = () => {
	const frame = useCurrentFrame();
	const hideText =
		getInputProps<{readonly sc23HideText: boolean}>().sc23HideText === true;

	const continuityOpacity = interpolate(frame, [18, 42], [1, 0], clamp);
	const oceanOpacity = interpolate(frame, [18, 42], [0, 1], clamp);
	const oceanScale = interpolate(frame, [42, 223, 384], [1, 1.07, 1.11], {
		...clamp,
		easing: Easing.inOut(Easing.quad),
	});
	const oceanPan = interpolate(frame, [42, 223, 384], [0, -38, -70], clamp);
	const attackScale = interpolate(
		frame,
			[
				384, 535, 565, 600, 648, 678, 750, 790, 840, 900, 950, 1091,
				DURATION - 1,
			],
			[
				1, 1.05, 1.8, 1.8, 1.8, 1.8, 1.8, 1.8, 1.4375, 1.14, 1.045,
				1.045, 1.045,
			],
		{
			...clamp,
			easing: Easing.inOut(Easing.quad),
		},
	);
	const attackPan = interpolate(
		frame,
			[
				384, 535, 565, 600, 648, 678, 750, 790, 840, 900, 950, 1091,
			],
			[0, -48, 600, 600, -768, -580, -580, -768, -420, -110, -110, -110],
		{
			...clamp,
			easing: Easing.inOut(Easing.quad),
		},
	);
	const openingJolt = interpolate(frame, [384, 386, 391], [0, -8, 0], clamp);
	const earlierOpacity = interpolate(
		frame,
		[102, 113, 201, 215],
		[0, 1, 1, 0],
		clamp,
	);
	const warfareOpacity = interpolate(
		frame,
		[223, 238, 350, 376],
		[0, 1, 1, 0],
		clamp,
	);
	const attackWarfareOpacity = interpolate(
		frame,
		[384, 396, 490, 514],
		[0, 1, 1, 0],
		clamp,
	);
	const americaOpacity = interpolate(
		frame,
		[678, 692, 825, 841],
		[0, 1, 1, 0],
		clamp,
	);
	const telegramOpacity = interpolate(
		frame,
		[950, 972, DURATION - 1],
		[0, 1, 1],
		clamp,
	);
	const telegramX = interpolate(
		frame,
		[950, 990, DURATION - 1],
		[2040, 1320, 1320],
		{
			...clamp,
			easing: Easing.out(Easing.cubic),
		},
	);
	const lateVeil = interpolate(
		frame,
		[925, 990, DURATION - 1],
		[0, 0.18, 0.18],
		clamp,
	);
		const attackOpacity = interpolate(frame, [749, 750], [1, 0], clamp);
		const oceanReturnOpacity = interpolate(frame, [749, 750], [0, 1], clamp);

	return (
		<AbsoluteFill style={{backgroundColor: '#101820', overflow: 'hidden'}}>
				{frame >= 18 && (frame < 384 || frame >= 750) ? (
				<div
					style={{
						position: 'absolute',
						inset: 0,
							opacity: frame < 384 ? oceanOpacity : oceanReturnOpacity,
						transform: `translateX(${oceanPan}px)`,
					}}
				>
					<Img
						alt=""
						src={asset('bg_u_boat_ocean.png')}
						style={{
							position: 'absolute',
							inset: 0,
							width: '100%',
							height: '100%',
							objectFit: 'cover',
							transform: `scale(${oceanScale})`,
							transformOrigin: 'center center',
						}}
					/>
				</div>
			) : null}

			{frame < 42 ? (
				<Img
					alt=""
					src={staticFile('qa/SC23/continuity/SC22_final_last_frame.png')}
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
						objectFit: 'cover',
						opacity: continuityOpacity,
					}}
				/>
			) : null}

			{frame >= 384 ? (
				<div
					style={{
						position: 'absolute',
						inset: 0,
							opacity: attackOpacity,
						transform: `translateX(${attackPan + openingJolt}px)`,
					}}
				>
					<Img
						alt=""
						src={asset('scene_p5_01_u_boat_attack.png')}
						style={{
							position: 'absolute',
							inset: 0,
							width: '100%',
							height: '100%',
							objectFit: 'cover',
							transform: `scale(${attackScale})`,
							transformOrigin: 'center center',
						}}
					/>
					<div
						style={{
							position: 'absolute',
							inset: 0,
							background:
								'linear-gradient(90deg, rgba(5, 10, 15, .56) 0%, rgba(5, 10, 15, .25) 39%, transparent 72%), linear-gradient(0deg, rgba(5, 10, 15, .24), transparent 32%)',
						}}
					/>
					<div
						style={{
							position: 'absolute',
							inset: 0,
							backgroundColor: '#071018',
							opacity: lateVeil,
						}}
					/>
				</div>
			) : null}

			{!hideText && frame >= 102 && frame < 215 ? (
				<div style={{...labelBox, opacity: earlierOpacity, top: 72}}>
					<div style={kickerStyle}>EARLIER — 1917</div>
					<div style={headlineStyle}>WHILE RUSSIA WAS STILL FIGHTING</div>
				</div>
			) : null}

			{!hideText && frame >= 223 && frame < 376 ? (
				<div
					style={{
						...labelBox,
						opacity: warfareOpacity,
						top: 72,
						maxWidth: 1120,
					}}
				>
					<div style={kickerStyle}>BERLIN RESUMES THE CAMPAIGN</div>
					<div style={headlineStyle}>UNRESTRICTED SUBMARINE WARFARE</div>
				</div>
			) : null}

			{!hideText && frame >= 384 && frame < 535 ? (
				<div
					style={{
						...labelBox,
						opacity: attackWarfareOpacity,
						top: 72,
						maxWidth: 1120,
					}}
				>
					<div style={kickerStyle}>NO WARNING</div>
					<div style={headlineStyle}>UNRESTRICTED SUBMARINE WARFARE</div>
				</div>
			) : null}

			{!hideText && frame >= 678 && frame < 841 ? (
				<div style={{...labelBox, opacity: americaOpacity, top: 72}}>
					<div style={kickerStyle}>THE GAMBLE BACKFIRES</div>
					<div style={headlineStyle}>AMERICA WAS WATCHING.</div>
				</div>
			) : null}

			{frame >= 950 ? (
				<div
					style={{
						position: 'absolute',
						left: telegramX,
						top: 32,
						width: 540,
						opacity: telegramOpacity,
						filter: 'drop-shadow(0 16px 20px rgba(0,0,0,.44))',
						transform: 'rotate(-1deg)',
						border: '2px solid rgba(31, 28, 24, .72)',
					}}
				>
					<Img
						alt="Telegram handoff"
						src={staticFile(
							'qa/SC23/continuity/SC26_telegram_header_handoff.png',
						)}
						style={{display: 'block', width: '100%', height: 'auto'}}
					/>
				</div>
			) : null}
		</AbsoluteFill>
	);
};

const labelBox: React.CSSProperties = {
	position: 'absolute',
	left: 78,
	maxWidth: 940,
	padding: '16px 24px 18px',
	borderLeft: '7px solid #c9a568',
	backgroundColor: 'rgba(8, 14, 19, .78)',
	color: '#f5eddd',
	fontFamily: 'Georgia, serif',
	textShadow: '0 3px 10px rgba(0,0,0,.45)',
};

const kickerStyle: React.CSSProperties = {
	marginBottom: 8,
	color: '#dfc28a',
	fontFamily: 'Arial, sans-serif',
	fontSize: 22,
	fontWeight: 700,
	letterSpacing: 2.2,
};

const headlineStyle: React.CSSProperties = {
	fontSize: 50,
	fontWeight: 700,
	letterSpacing: 0.7,
	lineHeight: 1.1,
};
