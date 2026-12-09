import React from 'react';
import {
	AbsoluteFill,
	Img,
	Sequence,
	interpolate,
	staticFile,
	useCurrentFrame,
} from 'remotion';

type Keyframes = {
	input: number[];
	output: number[];
};

const valueAt = (frame: number, keyframes: Keyframes) =>
	interpolate(frame, keyframes.input, keyframes.output, {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

type AnimatedSceneImageProps = {
	src: string;
	scale: Keyframes;
	translateX: Keyframes;
	translateY: Keyframes | null;
	opacity: Keyframes | null;
	shake: Keyframes | null;
	shakeAmount: number | null;
};

const AnimatedSceneImage: React.FC<AnimatedSceneImageProps> = ({
	src,
	scale,
	translateX,
	translateY,
	opacity,
	shake,
	shakeAmount,
}) => {
	const frame = useCurrentFrame();
	const shakeValue = shake === null ? 0 : valueAt(frame, shake);
	const amount = shakeAmount ?? 4;
	const shakeX = Math.sin(frame * 2.3) * shakeValue * amount;
	const shakeY = Math.cos(frame * 2.7) * shakeValue * amount * 0.7;
	const y = translateY === null ? 0 : valueAt(frame, translateY);

	return (
		<AbsoluteFill style={{backgroundColor: '#120e0b', overflow: 'hidden'}}>
			<Img
				src={staticFile(src)}
				style={{
					width: '100%',
					height: '100%',
					objectFit: 'cover',
					scale: valueAt(frame, scale),
					translate: `${valueAt(frame, translateX) + shakeX}px ${y + shakeY}px`,
					opacity: opacity === null ? 1 : valueAt(frame, opacity),
				}}
			/>
		</AbsoluteFill>
	);
};

const scene01 = () => (
	<AnimatedSceneImage
		src="assets/scenes/scene_01_europe_1914.png"
		scale={{input: [0, 119], output: [1, 1.07]}}
		translateX={{input: [0, 119], output: [0, -40]}}
		translateY={{input: [0, 119], output: [0, 8]}}
		opacity={null}
		shake={null}
		shakeAmount={null}
	/>
);

const scene02 = () => (
	<AnimatedSceneImage
		src="assets/scenes/scene_02_major_powers.png"
		scale={{input: [0, 149], output: [1.03, 1.05]}}
		translateX={{input: [0, 60, 105, 149], output: [0, -430, 0, 430]}}
		translateY={{input: [0, 149], output: [0, 0]}}
		opacity={null}
		shake={null}
		shakeAmount={null}
	/>
);

const scene03 = () => (
	<AnimatedSceneImage
		src="assets/scenes/scene_03_sarajevo.png"
		scale={{input: [0, 75, 149], output: [1, 1.07, 1.07]}}
		translateX={{input: [0, 75, 120, 149], output: [130, 130, -180, -180]}}
		translateY={{input: [0, 149], output: [0, 4]}}
		shake={{input: [120, 132, 149], output: [0, 1, 0]}}
		shakeAmount={5}
		opacity={null}
	/>
);

const scene04 = () => (
	<AnimatedSceneImage
		src="assets/scenes/scene_04_trench_warfare.png"
		scale={{input: [0, 179], output: [1, 1.06]}}
		translateX={{input: [0, 90, 135, 179], output: [0, 0, -120, -120]}}
		translateY={{input: [0, 179], output: [0, 5]}}
		shake={{input: [135, 150, 179], output: [0, 1, 0]}}
		opacity={null}
		shakeAmount={null}
	/>
);

const scene05 = () => (
	<AnimatedSceneImage
		src="assets/scenes/scene_05_new_weapons.png"
		scale={{input: [0, 179], output: [1.02, 1.05]}}
		translateX={{input: [0, 60, 120, 179], output: [300, 0, -300, -300]}}
		translateY={{input: [0, 179], output: [0, 0]}}
		opacity={null}
		shake={null}
		shakeAmount={null}
	/>
);

const scene06 = () => (
	<AnimatedSceneImage
		src="assets/scenes/scene_06_end_title.png"
		scale={{input: [0, 119], output: [1, 1.02]}}
		translateX={{input: [0, 119], output: [0, -10]}}
		opacity={{input: [0, 18, 96, 119], output: [0, 1, 1, 0]}}
		translateY={null}
		shake={null}
		shakeAmount={null}
	/>
);

export const WWIYoutube30s: React.FC = () => (
	<AbsoluteFill style={{backgroundColor: '#120e0b'}}>
		<Sequence durationInFrames={120}>
			{scene01()}
		</Sequence>
		<Sequence from={120} durationInFrames={150}>
			{scene02()}
		</Sequence>
		<Sequence from={270} durationInFrames={150}>
			{scene03()}
		</Sequence>
		<Sequence from={420} durationInFrames={180}>
			{scene04()}
		</Sequence>
		<Sequence from={600} durationInFrames={180}>
			{scene05()}
		</Sequence>
		<Sequence from={780} durationInFrames={120}>
			{scene06()}
		</Sequence>
	</AbsoluteFill>
);
