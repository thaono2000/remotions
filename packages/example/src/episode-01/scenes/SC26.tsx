import React from 'react';
import {
	AbsoluteFill,
	Img,
	interpolate,
	staticFile,
	useCurrentFrame,
} from 'remotion';

const FPS = 30;
const NARRATION_WORDS_PER_MINUTE = 135;
const CROSSFADE_FRAMES = Math.ceil(0.25 * FPS);
const clamp = {
	extrapolateLeft: 'clamp',
	extrapolateRight: 'clamp',
} as const;

const narration = [
	"In 1918, Germany’s allies collapsed, and its own war effort was close to breaking.",
	'Food shortages spread, and unrest reached soldiers and civilians across the home front.',
	'As revolution closed in, Kaiser Wilhelm II fled Germany for the Netherlands.',
	'The final signatures were placed aboard a railway carriage.',
	'On 11 November 1918, German representatives signed the armistice. The guns fell silent because the Central Powers had collapsed—not because victory came overnight.',
] as const;

const beatSpecs = [
	{words: narration[0].trim().split(/\s+/).length, holdSeconds: 0.8, transitionSeconds: 0},
	{words: narration[1].trim().split(/\s+/).length, holdSeconds: 1.1, transitionSeconds: 0},
	{words: narration[2].trim().split(/\s+/).length, holdSeconds: 0.9, transitionSeconds: 0.25},
	{words: narration[3].trim().split(/\s+/).length, holdSeconds: 1.2, transitionSeconds: 0.25},
	{words: narration[4].trim().split(/\s+/).length, holdSeconds: 2, transitionSeconds: 0},
	{words: 0, holdSeconds: 1, transitionSeconds: 0},
] as const;

const beatFrameCounts = beatSpecs.map((beat) =>
	Math.ceil(
		((beat.words * 60) / NARRATION_WORDS_PER_MINUTE +
			beat.holdSeconds +
			beat.transitionSeconds) *
			FPS,
	),
);

const beatStartFrame = (beatIndex: number) =>
	beatFrameCounts.slice(0, beatIndex).reduce((sum, frames) => sum + frames, 0);

export const SC26_DURATION_IN_FRAMES = beatFrameCounts.reduce(
	(sum, frames) => sum + frames,
	0,
);

export const SC26: React.FC = () => {
	const frame = useCurrentFrame();
	const wilhelmStart = beatStartFrame(2);
	const signingStart = beatStartFrame(3);
	const dateStart = beatStartFrame(4);
	const quietStart = beatStartFrame(5);
	const finalFrame = SC26_DURATION_IN_FRAMES - 1;

	const collapseOpacity = interpolate(
		frame,
		[wilhelmStart, wilhelmStart + CROSSFADE_FRAMES],
		[1, 0],
		clamp,
	);
	const wilhelmOpacity =
		frame < wilhelmStart + CROSSFADE_FRAMES
			? interpolate(
					frame,
					[wilhelmStart, wilhelmStart + CROSSFADE_FRAMES],
					[0, 1],
					clamp,
				)
			: interpolate(
					frame,
					[signingStart, signingStart + CROSSFADE_FRAMES],
					[1, 0],
					clamp,
				);
	const signingOpacity = interpolate(
		frame,
		[signingStart, signingStart + CROSSFADE_FRAMES],
		[0, 1],
		clamp,
	);

	const collapseScale = interpolate(
		frame,
		[0, beatStartFrame(1), beatStartFrame(2)],
		[1, 1.08, 1.16],
		clamp,
	);
	const collapseX = interpolate(
		frame,
		[beatStartFrame(1), beatStartFrame(2)],
		[0, -130],
		clamp,
	);
	const wilhelmScale = interpolate(
		frame,
		[wilhelmStart, signingStart],
		[1, 1.09],
		clamp,
	);
	const wilhelmX = interpolate(
		frame,
		[wilhelmStart, signingStart],
		[0, -36],
		clamp,
	);
	const signingScale = interpolate(
		frame,
		[signingStart, dateStart, quietStart],
		[1, 1.1, 1.12],
		clamp,
	);
	const yearOpacity = interpolate(
		frame,
		[wilhelmStart - 16, wilhelmStart],
		[1, 0],
		clamp,
	);
	const armisticeOpacity = interpolate(
		frame,
		[dateStart, dateStart + 16],
		[0, 1],
		clamp,
	);
	const armisticeTranslateY = interpolate(
		frame,
		[dateStart, dateStart + 16],
		[12, 0],
		clamp,
	);
	const quietVeilOpacity = interpolate(
		frame,
		[quietStart, quietStart + 15, finalFrame],
		[0, 0.24, 0.24],
		clamp,
	);

	return (
		<AbsoluteFill style={{backgroundColor: '#111416', overflow: 'hidden'}}>
			{frame < wilhelmStart + CROSSFADE_FRAMES ? (
				<Img
					alt="Exhausted German soldiers, unrest, and food shortages in 1918"
					src={staticFile('assets/scene_p7_01_germany_collapse.png')}
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
						objectFit: 'cover',
						objectPosition: 'center',
						transformOrigin: 'center center',
						scale: collapseScale,
						translate: `${collapseX}px 0px`,
						opacity: collapseOpacity,
					}}
				/>
			) : null}

			{frame >= wilhelmStart && frame < signingStart + CROSSFADE_FRAMES ? (
				<Img
					alt="Kaiser Wilhelm II leaves Germany by train"
					src={staticFile('assets/scene_p7_02_wilhelm_flees.png')}
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
						objectFit: 'cover',
						objectPosition: 'center',
						transformOrigin: 'center center',
						scale: wilhelmScale,
						translate: `${wilhelmX}px 0px`,
						opacity: wilhelmOpacity,
					}}
				/>
			) : null}

			{frame >= signingStart ? (
				<Img
					alt="German representatives sign the armistice"
					src={staticFile('assets/scene_p7_03_armistice_signed.png')}
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
						objectFit: 'cover',
						objectPosition: 'center',
						transformOrigin: 'center center',
						scale: signingScale,
						opacity: signingOpacity,
					}}
				/>
			) : null}

			<div
				style={{
					position: 'absolute',
					inset: 0,
					background:
						'linear-gradient(0deg, rgba(8,10,12,.24), transparent 45%), linear-gradient(90deg, rgba(8,10,12,.12), transparent 62%)',
				}}
			/>

			{frame < wilhelmStart + CROSSFADE_FRAMES ? (
				<div style={{...yearPanel, opacity: yearOpacity}}>1918</div>
			) : null}

			{frame >= dateStart ? (
				<div
					style={{
						...armisticePanel,
						opacity: armisticeOpacity,
						translate: `0px ${armisticeTranslateY}px`,
					}}
				>
					11 NOVEMBER — ARMISTICE
				</div>
			) : null}

			<div
				style={{
					position: 'absolute',
					inset: 0,
					backgroundColor: '#0b0d0f',
					opacity: quietVeilOpacity,
					pointerEvents: 'none',
				}}
			/>
		</AbsoluteFill>
	);
};

const yearPanel: React.CSSProperties = {
	position: 'absolute',
	left: 78,
	top: 64,
	minWidth: 160,
	padding: '13px 22px 15px',
	borderLeft: '6px solid #d7b879',
	backgroundColor: 'rgba(9,15,19,.84)',
	color: '#f5eddc',
	fontFamily: 'Georgia, serif',
	fontSize: 38,
	fontWeight: 700,
	letterSpacing: 1,
	textShadow: '0 3px 12px rgba(0,0,0,.45)',
};

const armisticePanel: React.CSSProperties = {
	position: 'absolute',
	left: 78,
	bottom: 72,
	padding: '15px 22px 18px',
	borderLeft: '6px solid #d7b879',
	backgroundColor: 'rgba(9,15,19,.86)',
	color: '#f5eddc',
	fontFamily: 'Georgia, serif',
	fontSize: 36,
	fontWeight: 700,
	letterSpacing: 0.3,
	textShadow: '0 3px 12px rgba(0,0,0,.45)',
};
