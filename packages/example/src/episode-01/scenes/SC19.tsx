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

export const SC19: React.FC = () => {
	const frame = useCurrentFrame();
	const hideText = getInputProps().sc19HideText === true;
	const cameraScale = interpolate(frame, [0, 438, 720, 780, 1020, 1079], [1.36, 1.36, 1.46, 1.46, 1.16, 1.16], {
		...clamp,
		easing: Easing.inOut(Easing.quad),
	});
	const cameraX = interpolate(frame, [780, 1020, 1079], [0, -18, -18], clamp);
	const soldierEnter = interpolate(frame, [120, 186], [470, 0], {
		...clamp,
		easing: Easing.out(Easing.cubic),
	});
	const soldierRetreat = interpolate(frame, [570, 630], [0, 34], clamp);
	const headlineOpacity = interpolate(frame, [300, 328, 780, 810], [0, 1, 1, 0], clamp);
	const supportOpacity = interpolate(frame, [414, 438, 780, 810], [0, 1, 1, 0], clamp);
	const gasFrontHeight = interpolate(frame, [360, 510, 690], [0, 110, 220], clamp);
	const gasFrontOpacity = interpolate(
		frame,
		[360, 420, 690, 750],
		[0, 0.82, 0.86, 0],
		clamp,
	);
	const gasFrontTravel = interpolate(frame, [360, 690], [-100, 0], clamp);

	return (
		<AbsoluteFill style={{backgroundColor: '#20272a', overflow: 'hidden'}}>
			<div style={{position: 'absolute', inset: 0, translate: `${cameraX}px 0`}}>
				<div
					style={{
						position: 'absolute',
						inset: 0,
						scale: cameraScale,
						transformOrigin: 'left bottom',
						overflow: 'hidden',
					}}
				>
					<Img
						alt=""
						src={asset('bg_gas_attack_field.png')}
						style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}}
					/>
					{frame >= 120 ? (
						<div
							style={{
								position: 'absolute',
							left: 760 + soldierEnter + soldierRetreat,
								bottom: 36,
								width: 405,
								height: 540,
							}}
						>
							<div
								style={{
									position: 'absolute',
									left: '25%',
									width: '52%',
									bottom: -9,
									height: 20,
									borderRadius: '50%',
									background:
										'radial-gradient(ellipse, rgba(8,7,5,.62) 0%, rgba(8,7,5,.28) 52%, transparent 76%)',
								}}
							/>
							<Img
								alt=""
								src={asset('wwi_gas_mask_soldier_with_bayonet.png')}
								style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain'}}
							/>
						</div>
					) : null}
					<div
						style={{
							position: 'absolute',
							left: 0,
							width: '100%',
							bottom: 0,
							height: gasFrontHeight,
							clipPath:
								'polygon(0 22%, 14% 19%, 28% 24%, 42% 15%, 56% 21%, 70% 14%, 84% 22%, 100% 18%, 100% 100%, 0 100%)',
							background:
								'linear-gradient(180deg, rgba(152,165,100,0) 0%, rgba(152,165,100,.12) 22%, rgba(152,165,100,.31) 70%, rgba(152,165,100,.38) 100%)',
							opacity: gasFrontOpacity,
							transform: `translateX(${gasFrontTravel}%)`,
							pointerEvents: 'none',
							zIndex: 2,
						}}
					/>
				</div>
			</div>

			{!hideText ? (
				<div style={{position: 'absolute', left: 78, top: 62, maxWidth: 720}}>
					<div
						style={{
							display: 'inline-block',
							padding: '17px 26px',
							backgroundColor: 'rgba(13, 21, 28, 0.82)',
							borderLeft: '7px solid #c9a568',
							color: '#f5eddd',
							fontFamily: 'Georgia, serif',
							fontSize: 58,
							fontWeight: 700,
							letterSpacing: 1.2,
							lineHeight: 1.12,
							textShadow: '0 3px 10px rgba(0,0,0,.45)',
							opacity: headlineOpacity,
							translate: `0 ${(1 - headlineOpacity) * 14}px`,
						}}
					>
						POISON GAS
					</div>
					<div
						style={{
							marginTop: 10,
							display: 'table',
							padding: '9px 20px',
							backgroundColor: 'rgba(13, 21, 28, 0.78)',
							color: '#eee5d3',
							fontFamily: 'Georgia, serif',
							fontSize: 31,
							lineHeight: 1.3,
							textShadow: '0 2px 8px rgba(0,0,0,.4)',
							opacity: supportOpacity,
							translate: `0 ${(1 - supportOpacity) * 10}px`,
						}}
					>
						A NEW KIND OF WAR.
					</div>
				</div>
			) : null}
		</AbsoluteFill>
	);
};
