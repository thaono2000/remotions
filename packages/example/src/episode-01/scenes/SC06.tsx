import React from 'react';
import {
	AbsoluteFill,
	Img,
	interpolate,
	staticFile,
	useCurrentFrame,
} from 'remotion';

const clamp = {
	extrapolateLeft: 'clamp' as const,
	extrapolateRight: 'clamp' as const,
};
const asset = (name: string) => staticFile(`assets/${name}`);

export const SC06: React.FC = () => {
	const frame = useCurrentFrame();
	const mapOpacity = interpolate(frame, [0, 58, 88], [1, 1, 0], clamp);
	const streetOpacity = interpolate(
		frame,
		[58, 88, 145, 165],
		[0, 1, 1, 0],
		clamp,
	);
	const arrivalOpacity = interpolate(
		frame,
		[145, 165, 530, 548],
		[0, 1, 1, 0],
		clamp,
	);
	const motorcadeOpacity = interpolate(frame, [530, 548], [0, 1], clamp);
	const mapScale = interpolate(frame, [0, 58, 88], [1, 1.2, 2.45], clamp);
	const arrivalScale = interpolate(
		frame,
		[145, 205, 250, 320, 360, 430, 460, 530],
		[1.02, 1.02, 1.25, 1.25, 1.28, 1.28, 1.04, 1.04],
		clamp,
	);
	const arrivalX = interpolate(
		frame,
		[145, 205, 250, 320, 360, 430, 460, 530],
		[0, 0, 110, 110, -170, -170, 0, 0],
		clamp,
	);
	const carX =
		frame < 820
			? interpolate(frame, [630, 819], [650, 330], clamp)
			: interpolate(frame, [820, 909], [330, 450], clamp);
	const streetX = interpolate(frame, [630, 819], [0, -65], clamp);
	const carScale =
		frame < 820
			? interpolate(frame, [630, 819], [0.55, 0.98], clamp)
			: interpolate(frame, [820, 909], [0.72, 0.78], clamp);
	const carBottom =
		frame < 820 ? interpolate(frame, [630, 819], [250, 50], clamp) : 50;
	const wheelDistance =
		frame < 820
			? Math.hypot(650 - carX, 250 - carBottom)
			: Math.hypot(320, 200) + carX - 330;
	const caption =
		frame >= 88 && frame < 165
			? {
					text: 'SARAJEVO',
					opacity: interpolate(frame, [88, 100, 145, 165], [0, 1, 1, 0], clamp),
					support: frame >= 112 ? '28 JUNE 1914' : null,
				}
			: frame >= 250 && frame < 335
				? {
						text: 'ARCHDUKE FRANZ FERDINAND',
						opacity: interpolate(
							frame,
							[250, 262, 322, 335],
							[0, 1, 1, 0],
							clamp,
						),
						support: null,
					}
				: frame >= 360 && frame < 455
					? {
							text: 'SOPHIE — DUCHESS OF HOHENBERG',
							opacity: interpolate(
								frame,
								[360, 372, 442, 455],
								[0, 1, 1, 0],
								clamp,
							),
							support: null,
						}
					: null;

	return (
		<AbsoluteFill style={{backgroundColor: '#17232b', overflow: 'hidden'}}>
			{frame < 165 ? (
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
			{frame < 90 ? (
				<Img
					src={staticFile('qa/SC06_continuity/SC05_final_frame.png')}
					alt=""
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
						objectFit: 'cover',
						transform: `scale(${mapScale})`,
						transformOrigin: '936px 556px',
						opacity: mapOpacity,
					}}
				/>
			) : null}
			{frame >= 145 && frame < 548 ? (
				<Img
					src={asset('scene_p2_01_franz_arrives_v3.png')}
					alt=""
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
						objectFit: 'cover',
						transform: `translateX(${arrivalX}px) scale(${arrivalScale})`,
						opacity: arrivalOpacity,
					}}
				/>
			) : null}
			{frame >= 530 && frame < 630 ? (
				<Img
					src={asset('scene_p2_02_motorcade_wide.png')}
					alt=""
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
						objectFit: 'cover',
						transform: `translateX(${interpolate(frame, [530, 630], [30, -50], clamp)}px) scale(1.04)`,
						opacity: motorcadeOpacity,
					}}
				/>
			) : null}
			{frame >= 630 ? (
				<>
					<Img
						src={asset(
							frame < 820
								? 'bg_sarajevo_street_wide.png'
								: 'bg_sarajevo_cafe_corner.png',
						)}
						alt=""
						style={{
							position: 'absolute',
							inset: 0,
							width: '100%',
							height: '100%',
							objectFit: 'cover',
							transform:
								frame < 820
									? `translateX(${streetX}px) scale(1.04)`
									: undefined,
						}}
					/>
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
							bottom: carBottom,
							width: 1050 * carScale,
							height: (1050 * 941 * carScale) / 1672,
						}}
					>
						<Img
							src={asset('sc06_motorcade_cutout_v2.png')}
							alt=""
							style={{width: '100%', height: '100%', position: 'absolute'}}
						/>
						{[
							{cx: 157, cy: 438, radius: 42, axleRadius: 58},
							{cx: 718, cy: 512, radius: 54, axleRadius: 76},
						].map(({cx, cy, radius, axleRadius}) => (
							<Img
								key={cx}
								src={asset('sc06_motorcade_cutout_v2.png')}
								alt=""
								style={{
									position: 'absolute',
									width: '100%',
									height: '100%',
									clipPath: `circle(${(radius / 1050) * 100}% at ${(cx / 1050) * 100}% ${(cy / ((1050 * 941) / 1672)) * 100}%)`,
									transformOrigin: `${(cx / 1050) * 100}% ${(cy / ((1050 * 941) / 1672)) * 100}%`,
									transform: `rotate(${(wheelDistance / (axleRadius * carScale)) * (180 / Math.PI)}deg)`,
								}}
							/>
						))}
					</div>
				</>
			) : null}
			{caption ? (
				<div
					style={{
						position: 'absolute',
						top: 40,
						left: 72,
						right: 72,
						zIndex: 4,
						textAlign: 'center',
						opacity: caption.opacity,
						transform: `translateY(${interpolate(caption.opacity, [0, 1], [12, 0], clamp)}px)`,
						fontFamily: 'Georgia, serif',
						fontSize: 50,
						fontWeight: 700,
						letterSpacing: 1.5,
						color: '#f0b462',
						textShadow: '0 4px 18px rgba(0,0,0,.95)',
					}}
				>
					{caption.text}
					{caption.support ? (
						<div
							style={{
								marginTop: 10,
								fontFamily: 'Arial, sans-serif',
								fontSize: 24,
								letterSpacing: 2,
								color: '#f3ead9',
							}}
						>
							{caption.support}
						</div>
					) : null}
				</div>
			) : null}
		</AbsoluteFill>
	);
};
