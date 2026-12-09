import React from 'react';
import {
	AbsoluteFill,
	Easing,
	Img,
	interpolate,
	staticFile,
	useCurrentFrame,
} from 'remotion';

const DURATION = 1080;
const clamp = {
	extrapolateLeft: 'clamp',
	extrapolateRight: 'clamp',
} as const;
const asset = (name: string) => staticFile(`assets/${name}`);

export const SC25: React.FC = () => {
	const frame = useCurrentFrame();
	const harborScale = interpolate(frame, [0, 108, 286, 316], [1.035, 1.06, 1.105, 1.105], {
		...clamp,
		easing: Easing.inOut(Easing.quad),
	});
	const harborPan = interpolate(frame, [0, 108, 286, 316], [0, -14, -62, -72], clamp);
	const actorX = interpolate(frame, [0, 16, 84, 240], [-760, -760, 0, 0], {
		...clamp,
		easing: Easing.out(Easing.cubic),
	});
	const actorOpacity = interpolate(frame, [236, 254], [1, 0], clamp);
	const shadowOpacity = interpolate(
		frame,
		[26, 78, 232, 248],
		[0, 0.32, 0.32, 0],
		clamp,
	);
	const declarationOpacity = interpolate(
		frame,
		[108, 124, 238, 256],
		[0, 1, 1, 0],
		clamp,
	);
	const arrivalOpacity = interpolate(frame, [268, 316], [0, 1], clamp);
	const harborOpacity = interpolate(frame, [286, 316], [1, 0], clamp);
	const arrivalScale = interpolate(
		frame,
		[300, 455, 622, 790, 930, DURATION - 1],
			[1, 1.075, 1.14, 1.16, 1.105, 1.06],
		{...clamp, easing: Easing.inOut(Easing.quad)},
	);
	const arrivalX = interpolate(
		frame,
		[300, 455, 622, 790, 930, DURATION - 1],
			[0, -58, -120, 112, 48, 0],
		{...clamp, easing: Easing.inOut(Easing.quad)},
	);
	const declarationTranslate = interpolate(frame, [108, 130], [16, 0], clamp);
	const arrivalTextThree = interpolate(
		frame,
		[800, 818, DURATION - 1],
		[0, 1, 1],
		clamp,
	);
	const keySceneVeil = interpolate(
		frame,
		[800, 820, DURATION - 1],
		[0, 0.1, 0.1],
		clamp,
	);

	return (
		<AbsoluteFill style={{backgroundColor: '#111920', overflow: 'hidden'}}>
			{frame < 318 ? (
				<Img
					alt=""
					src={asset('bg_american_arrival_port.png')}
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
						objectFit: 'cover',
						transform: `translateX(${harborPan}px) scale(${harborScale})`,
						transformOrigin: 'center center',
						opacity: harborOpacity,
					}}
				/>
			) : null}

			{frame < 254 ? (
				<>
					<div
						style={{
							position: 'absolute',
							left: 198 + actorX,
							bottom: 44,
							width: 500,
							height: 42,
							borderRadius: '50%',
							background:
								'radial-gradient(ellipse, rgba(0,0,0,.54), transparent 72%)',
							opacity: shadowOpacity,
						}}
					/>
					<Img
						alt="Uncle Sam enters the harbor"
						src={asset('stern_uncle_sam_cartoon_character.png')}
						style={{
							position: 'absolute',
							left: 170 + actorX,
							bottom: 28,
							width: 570,
							height: 760,
							objectFit: 'contain',
							objectPosition: 'bottom center',
							opacity: actorOpacity,
						}}
					/>
				</>
			) : null}

			{frame >= 300 ? (
				<div
					style={{
						position: 'absolute',
						inset: 0,
						opacity: arrivalOpacity,
						overflow: 'hidden',
					}}
				>
					<Img
						alt="American troops and supplies arrive in France by ship"
						src={asset('scene_p5_04_american_troops_arrive.png')}
						style={{
							position: 'absolute',
							inset: 0,
							width: '100%',
							height: '100%',
							objectFit: 'cover',
							scale: arrivalScale,
							translate: `${arrivalX}px 0px`,
							transformOrigin: 'center center',
						}}
					/>
					<div
						style={{
							position: 'absolute',
							inset: 0,
							backgroundColor: '#10191e',
							opacity: keySceneVeil,
						}}
					/>
				</div>
			) : null}

			{frame < 318 ? (
				<div
					style={{
						position: 'absolute',
						inset: 0,
						background:
							'linear-gradient(90deg, rgba(8,14,18,.58), rgba(8,14,18,.04) 68%), linear-gradient(0deg, rgba(7,12,16,.35), transparent 45%)',
					}}
				/>
			) : null}

			{frame >= 108 && frame < 256 ? (
				<div
					style={{
						position: 'absolute',
						left: 102,
						top: 92,
						width: 960,
						padding: '16px 24px 20px',
						borderLeft: '6px solid #d7b879',
						backgroundColor: 'rgba(9,15,19,.82)',
						color: '#f5eddc',
						fontFamily: 'Georgia, serif',
						textShadow: '0 3px 12px rgba(0,0,0,.45)',
						opacity: declarationOpacity,
						translate: `0px ${declarationTranslate}px`,
					}}
				>
					<div style={kickerStyle}>APRIL 6, 1917</div>
					<div style={headlineStyle}>CONGRESS DECLARES WAR ON GERMANY</div>
				</div>
			) : null}

			{frame >= 800 ? (
				<div style={{...arrivalPanel, opacity: arrivalTextThree}}>
				<div style={arrivalHeadlineStyle}>THE BALANCE BEGINS TO SHIFT</div>
				</div>
			) : null}
		</AbsoluteFill>
	);
};

const kickerStyle: React.CSSProperties = {
	marginBottom: 8,
	color: '#e0c48f',
	fontFamily: 'Arial, sans-serif',
	fontSize: 23,
	fontWeight: 800,
	letterSpacing: 2.4,
};

const headlineStyle: React.CSSProperties = {
	fontSize: 50,
	fontWeight: 700,
	lineHeight: 1.1,
	letterSpacing: 0.2,
};

const arrivalPanel: React.CSSProperties = {
	position: 'absolute',
	left: 82,
	top: 52,
	maxWidth: 1270,
	padding: '14px 22px 18px',
	borderLeft: '6px solid #d7b879',
	backgroundColor: 'rgba(9,15,19,.84)',
	color: '#f5eddc',
	fontFamily: 'Georgia, serif',
	textShadow: '0 3px 12px rgba(0,0,0,.44)',
};

const arrivalHeadlineStyle: React.CSSProperties = {
	fontSize: 43,
	fontWeight: 700,
	lineHeight: 1.1,
	letterSpacing: 0.1,
};
