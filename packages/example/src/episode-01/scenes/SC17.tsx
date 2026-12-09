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
const SOURCE_W = 1672;
const SOURCE_H = 941;
const CLAMP = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const EASE = Easing.inOut(Easing.cubic);
const asset = (name: string) => staticFile('assets/' + name);
const qaAsset = (name: string) => staticFile('qa/SC17/continuity/' + name);
const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;
const progress = (frame: number, from: number, to: number) =>
	interpolate(frame, [from, to], [0, 1], {...CLAMP, easing: EASE});

type Crop = {readonly x: number; readonly y: number; readonly w: number};

const P_BOOT: Crop = {x: 560, y: 491, w: 800};
const P_BOOT_PUSH: Crop = {x: 572, y: 498, w: 776};
const P_RAT: Crop = {x: 872, y: 491, w: 800};
const P_WIDE: Crop = {x: 40, y: 22, w: 1592};
const P_LETTER: Crop = {x: 150, y: 190, w: 800};
const P_NIGHT: Crop = {x: 0, y: 0, w: 1000};
const T_B5: Crop = {x: 230, y: 238, w: 1250};
const T_LADDER: Crop = {x: 900, y: 0, w: 772};

const mixCrop = (from: Crop, to: Crop, amount: number): Crop => ({
	x: lerp(from.x, to.x, amount),
	y: lerp(from.y, to.y, amount),
	w: lerp(from.w, to.w, amount),
});

const trenchCropAt = (frame: number): Crop => {
	if (frame < 180) {
		return mixCrop(P_BOOT, P_BOOT_PUSH, progress(frame, 34, 180));
	}

	if (frame < 260) {
		return mixCrop(P_BOOT_PUSH, P_RAT, progress(frame, 180, 260));
	}

	if (frame < 360) {
		return P_RAT;
	}

	if (frame < 430) {
		return mixCrop(P_RAT, P_WIDE, progress(frame, 360, 430));
	}

	if (frame < 600) {
		return P_WIDE;
	}

	if (frame < 680) {
		return mixCrop(P_WIDE, P_LETTER, progress(frame, 600, 680));
	}

	if (frame < 700) {
		return P_LETTER;
	}

	if (frame < 860) {
		return mixCrop(P_LETTER, P_NIGHT, progress(frame, 700, 860));
	}

	return P_NIGHT;
};

const CropWorld: React.FC<{
	readonly src: string;
	readonly crop: Crop;
	readonly opacity: number;
	readonly imageFilter: string;
	readonly screenTransform: string;
	readonly children: React.ReactNode;
}> = ({src, crop, opacity, imageFilter, screenTransform, children}) => {
	const scale = WIDTH / crop.w;
	return (
		<AbsoluteFill style={{overflow: 'hidden', opacity}}>
			<div style={{position: 'absolute', inset: 0, transform: screenTransform}}>
				<Img
					alt=""
					src={asset(src)}
					style={{
						position: 'absolute',
						width: SOURCE_W * scale,
						height: SOURCE_H * scale,
						left: -crop.x * scale,
						top: -crop.y * scale,
						filter: imageFilter,
					}}
				/>
				<div
					style={{
						position: 'absolute',
						width: SOURCE_W,
						height: SOURCE_H,
						left: -crop.x * scale,
						top: -crop.y * scale,
						transform: 'scale(' + scale + ')',
						transformOrigin: 'top left',
					}}
				>
					{children}
				</div>
			</div>
		</AbsoluteFill>
	);
};

export const SC17: React.FC = () => {
	const frame = useCurrentFrame();
	const hideText = getInputProps().sc17HideText === true;
	const dawnReveal = progress(frame, 870, 894);
	const introReveal = progress(frame, 10, 34);
	const night = progress(frame, 680, 740);
	const crop = trenchCropAt(frame);
	const weatherOpacity = frame < 680 ? 0.26 : 0.26 * (1 - 0.6 * progress(frame, 680, 860));
	const supportMode = frame >= 760 ? 'boredom' : frame >= 280 ? 'rats' : 'mud';
	const supportVisible = (frame >= 70 && frame < 376) || (frame >= 760 && frame < 886);
	const supportOpacity = hideText || !supportVisible
		? 0
		: (frame >= 760 ? progress(frame, 760, 774) : progress(frame, 70, 84)) *
			  (frame >= 760 ? 1 - progress(frame, 870, 886) : 1 - progress(frame, 360, 376));
	const headlineOpacity = hideText
		? 0
		: progress(frame, 450, 472) * (1 - progress(frame, 590, 606));
	const signalJolt = frame >= 930 && frame <= 938 ? Math.sin(((frame - 930) / 8) * Math.PI) * 4 : 0;
	const signalPulse = frame >= 930 && frame <= 938 ? 0.35 * Math.sin(((frame - 930) / 8) * Math.PI) : 0;
	const finalFlash = 0.85 * progress(frame, 1096, 1109);
	const worldOneFilter =
		'saturate(' + lerp(0.88, 0.72, night) + ') brightness(' + lerp(0.96, 0.65, night) + ')';
	const worldTwoCrop =
		frame < 1000 ? T_B5 : mixCrop(T_B5, T_LADDER, progress(frame, 1000, 1080));
	const crouched = frame < 934;
	const actorHeight = crouched ? 306 : 420;
	const actorAlphaBottom = crouched ? 1406 / 1448 : 1413 / 1448;
	const actorWidth = actorHeight * (1086 / 1448);
	const actorTop = 880 - actorHeight * actorAlphaBottom;
	const worldTwoTransform =
		' translate(' + signalJolt + 'px ' + -signalJolt / 2 + 'px)';

	return (
		<AbsoluteFill style={{backgroundColor: '#11171b', overflow: 'hidden'}}>
			{frame < 894 ? (
				<CropWorld
					src="scene_p4_02_trench_life_mud_rats.png"
					crop={crop}
					opacity={(1 - dawnReveal) * introReveal}
					imageFilter={worldOneFilter}
					screenTransform="none"
				>
					<div
						style={{
							position: 'absolute',
							inset: 0,
							background: '#1d2a44',
							opacity: 0.62 * night,
							mixBlendMode: 'multiply',
						}}
					/>
					<div
						style={{
							position: 'absolute',
							inset: 0,
							background:
								'radial-gradient(circle 260px at 160px 250px, rgba(255,184,96,.48), transparent 75%), radial-gradient(circle 150px at 1000px 150px, rgba(255,157,98,.18), transparent 75%), radial-gradient(circle 150px at 1530px 70px, rgba(255,157,98,.18), transparent 75%)',
							opacity: night * (0.78 + 0.22 * Math.sin(frame * 0.11)),
							mixBlendMode: 'screen',
						}}
					/>
					{frame >= 34 && weatherOpacity > 0 ? (
						<svg
							width={SOURCE_W}
							height={SOURCE_H}
							style={{position: 'absolute', inset: 0, opacity: weatherOpacity}}
						>
							{Array.from({length: 18}, (_, i) => {
								const x = (i * 197 + 41) % SOURCE_W;
								const y = (i * 149 + frame * (0.65 + (i % 3) * 0.1)) % SOURCE_H;
								return (
									<line
										key={i}
										x1={x - 5}
										y1={y}
										x2={x}
										y2={y + 20}
										stroke="#d1d5d4"
										strokeOpacity={0.32}
										strokeWidth={0.7}
									/>
								);
							})}
						</svg>
					) : null}
					{frame >= 34 && frame < 360 ? (
						<svg
							width={SOURCE_W}
							height={SOURCE_H}
							style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
						>
							{[0, 1, 2].map((i) => {
								const phase = ((frame + i * 24) % 72) / 72;
								return (
									<ellipse
										key={i}
										cx={1150 + i * 85}
										cy={850 + (i % 2) * 22}
										rx={7 + phase * 15}
										ry={2 + phase * 4}
										fill="none"
										stroke="#d7ddda"
										strokeWidth={1.3}
										opacity={0.2 * (1 - phase)}
									/>
								);
							})}
						</svg>
					) : null}
				</CropWorld>
			) : null}

			{frame >= 870 ? (
				<CropWorld
					src="bg_trench_day.png"
					crop={worldTwoCrop}
					opacity={dawnReveal}
					imageFilter="saturate(0.9) brightness(1.02)"
					screenTransform={worldTwoTransform}
				>
					<div
						style={{
							position: 'absolute',
							inset: 0,
							background: 'linear-gradient(180deg, rgba(226,150,143,.36), rgba(226,150,143,.1) 28%, transparent 42%)',
							mixBlendMode: 'screen',
						}}
					/>
					<div
						style={{
							position: 'absolute',
							inset: 0,
							background: '#8faebd',
							mixBlendMode: 'multiply',
							opacity: 0.08,
						}}
					/>
					{frame >= 894 ? (
						<>
							<div
								style={{
									position: 'absolute',
									left: 600,
									top: 880,
									width: 240,
									height: 28,
									borderRadius: '50%',
									background: 'rgba(11,10,8,.42)',
									filter: 'blur(8px)',
									opacity: 0.6,
								}}
							/>
							<Img
								alt=""
								src={asset(crouched ? 'crouching_wwi_soldier_with_rifle.png' : 'skeptical_wwi_soldier_sprite.png')}
								style={{
									position: 'absolute',
									left: 720 - actorWidth / 2,
									top: actorTop,
									width: actorWidth,
									height: actorHeight,
									objectFit: 'contain',
									transformOrigin: 'center bottom',
								}}
							/>
						</>
					) : null}
					{signalPulse > 0 ? (
						<div
							style={{
								position: 'absolute',
								inset: 0,
								background: 'linear-gradient(180deg, rgba(255,255,255,.95), transparent 36%)',
								opacity: signalPulse,
								pointerEvents: 'none',
							}}
						/>
					) : null}
				</CropWorld>
			) : null}

			{frame < 34 ? (
				<Img
					alt=""
					src={qaAsset('SC16_final_last_frame.png')}
					style={{
						position: 'absolute',
						inset: 0,
						width: WIDTH,
						height: HEIGHT,
						opacity: 1 - introReveal,
					}}
				/>
			) : null}

			{!hideText && supportVisible ? (
				<div
					style={{
						position: 'absolute',
						right: 56,
						top: 48,
						padding: '11px 18px',
						backgroundColor: 'rgba(13,21,28,.76)',
						borderRight: '5px solid #c9a568',
						color: '#f5eddd',
						fontFamily: 'Georgia, serif',
						fontSize: 29,
						fontWeight: 700,
						letterSpacing: 0.6,
						lineHeight: 1.12,
						textShadow: '0 2px 8px rgba(0,0,0,.45)',
						opacity: supportOpacity,
					}}
				>
					<span>MUD.</span>
					{supportMode !== 'mud' ? (
						<span style={{opacity: progress(frame, 280, 294)}}> RATS.</span>
					) : null}
					{supportMode === 'boredom' ? (
						<span style={{opacity: progress(frame, 760, 774)}}> BOREDOM.</span>
					) : null}
				</div>
			) : null}

			{headlineOpacity > 0 ? (
				<div
					style={{
						position: 'absolute',
						top: 46,
						left: 0,
						right: 0,
						display: 'flex',
						justifyContent: 'center',
						opacity: headlineOpacity,
					}}
				>
					<div
						style={{
							padding: '13px 23px 15px',
							background: 'rgba(13,21,28,.86)',
							borderBottom: '5px solid #c9a568',
							color: '#f5eddd',
							fontFamily: 'Georgia, serif',
							fontSize: 38,
							fontWeight: 700,
							letterSpacing: 0.4,
							lineHeight: 1.1,
							textShadow: '0 3px 10px rgba(0,0,0,.45)',
							whiteSpace: 'nowrap',
						}}
					>
						THE WORST CAMPING TRIP IN HISTORY
					</div>
				</div>
			) : null}

			{finalFlash > 0 ? (
				<div
					style={{
						position: 'absolute',
						inset: 0,
						backgroundColor: '#fff4e5',
						opacity: finalFlash,
						pointerEvents: 'none',
					}}
				/>
			) : null}
		</AbsoluteFill>
	);
};
