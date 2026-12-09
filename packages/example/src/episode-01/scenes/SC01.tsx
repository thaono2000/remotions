import React from 'react';
import {AbsoluteFill, Img, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';

const image = (name: string) => staticFile(`assets/${name}`);
const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};

const fullFrame: React.CSSProperties = {
	position: 'absolute',
	top: 0,
	left: 0,
	width: '100%',
	height: '100%',
};

const TextBlock: React.FC<{
	readonly frame: number;
	readonly start: number;
	readonly end: number;
	readonly title: string;
	readonly secondary: string | null;
	readonly top: string;
	readonly fontSize: number;
}> = ({frame, start, end, title, secondary, top, fontSize}) => (
	<div
		style={{
			position: 'absolute',
			top,
			left: 0,
			width: '100%',
			textAlign: 'center',
			color: '#fff1cb',
			fontFamily: 'Arial, sans-serif',
			fontWeight: 800,
			textShadow: '0 5px 18px rgba(0, 0, 0, 0.72)',
			opacity: interpolate(frame, [start, start + 7, end - 8, end], [0, 1, 1, 0], clamp),
			translate: `0px ${interpolate(frame, [start, start + 7], ['16px', '0px'], clamp)}`,
		}}
	>
		<div style={{fontSize, letterSpacing: 4}}>{title}</div>
		{secondary !== null ? (
			<div style={{marginTop: 10, fontSize: 23, fontWeight: 600, letterSpacing: 1}}>{secondary}</div>
		) : null}
	</div>
);

const HookBackdrop: React.FC<{readonly frame: number; readonly reaction: boolean}> = ({
	frame,
	reaction,
}) => {
	const scale = reaction
		? interpolate(frame, [0, 58, 90, 119], [1.025, 1.04, 1.09, 1.09], clamp)
		: interpolate(frame, [0, 62, 96, 119], [1, 1.03, 1.07, 1.07], clamp);
	const driftX = reaction ? Math.sin(frame * 0.14) * 1.5 : 0;

	return (
		<Img
			alt=""
			src={image('scene_p1_01_this_is_fine_intro.png')}
			style={{
				...fullFrame,
				objectFit: 'cover',
				scale,
				translate: `${driftX}px 0px`,
			}}
		/>
	);
};

const Actor: React.FC<{
	readonly frame: number;
	readonly duration: number;
	readonly fromSrc: string;
	readonly toSrc: string | null;
	readonly side: 'left' | 'right';
	readonly width: string;
	readonly bottom: string;
	readonly flip: boolean;
	readonly entranceEnd: number;
	readonly swapStart: number;
	readonly swapEnd: number;
	readonly label: string | null;
	readonly labelStart: number;
	readonly labelEnd: number;
}> = ({
	frame,
	duration,
	fromSrc,
	toSrc,
	side,
	width,
	bottom,
	flip,
	entranceEnd,
	swapStart,
	swapEnd,
	label,
	labelStart,
	labelEnd,
}) => {
	const enter = interpolate(frame, [0, entranceEnd], [side === 'left' ? -46 : 46, 0], clamp);
	const settle = interpolate(frame, [entranceEnd, entranceEnd + 18, duration - 1], [0, -1, 0], clamp);
	const scale = interpolate(frame, [0, entranceEnd, duration - 1], [0.96, 1, 1.02], clamp);
	const poseOpacity =
		toSrc === null ? 0 : interpolate(frame, [swapStart, swapEnd], [0, 1], clamp);
	const labelOpacity =
		label === null
			? 0
			: interpolate(frame, [labelStart, labelStart + 8, labelEnd], [0, 1, 1], clamp);
	const labelLift =
		label === null ? 0 : interpolate(frame, [labelStart, labelStart + 8], [10, 0], clamp);
	const groundOpacity =
		label === null
			? 0
			: interpolate(frame, [Math.max(0, entranceEnd - 8), entranceEnd + 10], [0, 0.58], clamp);
	const style = {
		position: 'absolute' as const,
		bottom,
		[side]: '2%',
		width,
		zIndex: 3,
		objectFit: 'contain' as const,
		scale: flip ? `-${scale} ${scale}` : scale,
		translate: `${enter}% ${settle}%`,
	};
	const labelAnchorStyle = {
		position: 'absolute' as const,
		bottom: '57%',
		[side]: '2%',
		width,
		zIndex: 4,
		textAlign: 'center' as const,
		opacity: labelOpacity,
		scale,
		translate: `${enter}% ${settle}%`,
	};

	return (
		<>
			{label !== null ? (
				<div
					style={{
						position: 'absolute',
						bottom,
						[side]: '2%',
						width,
						height: '2.4%',
						borderRadius: '50%',
						backgroundColor: 'rgba(5, 8, 10, 0.72)',
						filter: 'blur(8px)',
						opacity: groundOpacity,
						scale: `${0.72 * scale} 1`,
						translate: `${enter}% ${settle}%`,
						zIndex: 2,
					}}
				/>
			) : null}
			<Img alt="" src={image(fromSrc)} style={{...style, opacity: 1 - poseOpacity}} />
			{toSrc !== null ? <Img alt="" src={image(toSrc)} style={{...style, opacity: poseOpacity}} /> : null}
			{label !== null ? (
				<div style={labelAnchorStyle}>
					<div
						style={{
							display: 'inline-block',
							padding: '6px 14px',
							backgroundColor: 'rgba(9, 17, 26, 0.92)',
							border: '1px solid rgba(255, 241, 203, 0.62)',
							color: '#fff2ca',
							fontSize: 22,
							fontWeight: 800,
							letterSpacing: 2,
							transform: `translateY(${labelLift}px)`,
						}}
					>
						{label}
					</div>
				</div>
			) : null}
		</>
	);
};

const MapCamera: React.FC<{
	readonly src: string;
	readonly scale: number;
	readonly translateX: number;
	readonly translateY: number;
	readonly children: React.ReactNode;
}> = ({src, scale, translateX, translateY, children}) => (
	<div style={{...fullFrame, overflow: 'hidden'}}>
		<div
			style={{
				...fullFrame,
				transformOrigin: 'center center',
				scale,
				translate: `${translateX}% ${translateY}%`,
			}}
		>
			<Img alt="" src={image(src)} style={{...fullFrame, objectFit: 'fill'}} />
			{children}
		</div>
	</div>
);

const Beat1: React.FC = () => {
	const frame = useCurrentFrame();
	const separation = interpolate(frame, [96, 119], [0, 0.48], clamp);

	return (
		<AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#241914'}}>
			<div style={{...fullFrame, opacity: interpolate(frame, [0, 8], [0, 1], clamp)}}>
				<HookBackdrop frame={frame} reaction={false} />
			</div>
			<div
				style={{
					...fullFrame,
					background: 'linear-gradient(90deg, transparent 42%, rgba(6, 10, 16, 0.72))',
					opacity: separation,
				}}
			/>
			<TextBlock frame={frame} start={10} end={112} title="EUROPE, 1914" secondary={null} top="8%" fontSize={64} />
		</AbsoluteFill>
	);
};

const Beat2: React.FC = () => {
	const frame = useCurrentFrame();

	return (
		<AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#1b1716'}}>
			<div style={{...fullFrame, opacity: 0.68}}>
				<HookBackdrop frame={frame} reaction />
			</div>
			<div style={{...fullFrame, backgroundColor: 'rgba(10, 12, 18, 0.28)'}} />
			<Actor
				frame={frame}
				duration={120}
				fromSrc="british_wwi_officer_meme_character.png"
				toSrc="skeptical_british_wwi_officer_cartoon.png"
				side="left"
				width="31%"
				bottom="-12%"
				flip={false}
				entranceEnd={24}
				swapStart={61}
				swapEnd={66}
				label={null}
				labelStart={0}
				labelEnd={0}
			/>
			<TextBlock frame={frame} start={17} end={108} title="THIS IS FINE." secondary={null} top="11%" fontSize={76} />
			<div
				style={{
					...fullFrame,
					background: 'radial-gradient(circle at 25% 58%, rgba(255, 151, 65, 0.24), transparent 24%)',
					opacity: interpolate(frame, [0, 58, 78, 119], [0, 0, 0.75, 0.25], clamp),
				}}
			/>
		</AbsoluteFill>
	);
};

const Beat3: React.FC = () => {
	const frame = useCurrentFrame();
	const scale = interpolate(frame, [0, 24, 95, 149], [1, 1.012, 1.04, 1.045], clamp);
	const pulse = interpolate(frame, [80, 96, 116, 136, 149], [0, 0.4, 0.12, 0.32, 0.2], clamp);

	return (
		<AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#203643'}}>
			<MapCamera src="bg_europe_1914.png" scale={scale} translateX={0} translateY={0}>
				<svg viewBox="0 0 100 100" preserveAspectRatio="none" style={fullFrame}>
					<ellipse cx="59" cy="56" rx="8" ry="7" fill="rgba(239, 63, 38, 0.55)" opacity={pulse} />
				</svg>
			</MapCamera>
			<div style={{...fullFrame, backgroundColor: 'rgba(7, 20, 29, 0.16)'}} />
			<TextBlock
				frame={frame}
				start={10}
				end={142}
				title="EUROPE — 1914"
				secondary="A CONTINENT UNDER PRESSURE"
				top="8%"
				fontSize={64}
			/>
		</AbsoluteFill>
	);
};

const Beat4: React.FC = () => {
	const frame = useCurrentFrame();
	const scale = interpolate(frame, [0, 60, 140, 179], [1.015, 1.025, 1.04, 1.045], clamp);

	return (
		<AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#1d2c37'}}>
			<MapCamera src="bg_europe_1914.png" scale={scale} translateX={0} translateY={0}>
				<div style={{...fullFrame, backgroundColor: 'rgba(7, 12, 18, 0.52)'}} />
			</MapCamera>
			<div
				style={{
					...fullFrame,
					zIndex: 1,
					background:
						'radial-gradient(ellipse at 18% 96%, rgba(210, 192, 157, 0.12), transparent 19%), radial-gradient(ellipse at 82% 96%, rgba(210, 192, 157, 0.12), transparent 19%)',
				}}
			/>
			<Actor
				frame={frame}
				duration={180}
				fromSrc="british_wwi_officer_meme_character.png"
				toSrc="skeptical_british_wwi_officer_cartoon.png"
				side="left"
				width="23%"
				bottom="1%"
				flip={false}
				entranceEnd={30}
				swapStart={60}
				swapEnd={68}
				label="BRITAIN"
				labelStart={90}
				labelEnd={100}
			/>
			<Actor
				frame={frame}
				duration={180}
				fromSrc="germany_idle.png"
				toSrc="germany_point.png"
				side="right"
				width="23%"
				bottom="1%"
				flip
				entranceEnd={60}
				swapStart={60}
				swapEnd={68}
				label="GERMANY"
				labelStart={90}
				labelEnd={100}
			/>
			<TextBlock
				frame={frame}
				start={114}
				end={180}
				title="RIVALRIES WERE GROWING."
				secondary={null}
				top="6%"
				fontSize={48}
			/>
		</AbsoluteFill>
	);
};

const Beat5: React.FC = () => {
	const frame = useCurrentFrame();
	const entente = interpolate(frame, [0, 24, 68], [0, 0.78, 0.78], clamp);
	const central = interpolate(frame, [48, 78, 102], [0, 0.8, 0.8], clamp);

	return (
		<AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#202a32'}}>
			<MapCamera
				src="bg_europe_1914.png"
				scale={interpolate(frame, [0, 65, 149], [1.01, 1.025, 1.035], clamp)}
				translateX={0}
				translateY={0}
			>
				<svg viewBox="0 0 100 100" preserveAspectRatio="none" style={fullFrame}>
					<ellipse cx="35" cy="39" rx="20" ry="18" fill="rgba(28, 115, 219, 0.62)" opacity={entente} />
					<ellipse cx="78" cy="34" rx="13" ry="16" fill="rgba(28, 115, 219, 0.62)" opacity={entente} />
					<ellipse cx="55" cy="43" rx="16" ry="17" fill="rgba(210, 56, 47, 0.68)" opacity={central} />
					<ellipse cx="66" cy="57" rx="11" ry="10" fill="rgba(210, 56, 47, 0.68)" opacity={central} />
				</svg>
				<div
					style={{
						position: 'absolute',
						left: '24%',
						top: '25%',
						padding: '7px 14px',
						backgroundColor: 'rgba(22, 82, 155, 0.9)',
						color: '#fff5d5',
						fontSize: 23,
						fontWeight: 800,
						letterSpacing: 2,
						opacity: entente,
					}}
				>
					ENTENTE
				</div>
				<div
					style={{
						position: 'absolute',
						left: '54%',
						top: '51%',
						padding: '7px 14px',
						backgroundColor: 'rgba(139, 42, 35, 0.92)',
						color: '#fff5d5',
						fontSize: 23,
						fontWeight: 800,
						letterSpacing: 2,
						opacity: central,
					}}
				>
					CENTRAL POWERS
				</div>
			</MapCamera>
			<TextBlock
				frame={frame}
				start={10}
				end={140}
				title="ALLIANCES"
				secondary="EUROPE HAD SPLIT INTO TWO CAMPS."
				top="7%"
				fontSize={62}
			/>
		</AbsoluteFill>
	);
};

const Beat6: React.FC = () => {
	const frame = useCurrentFrame();
	const scale = interpolate(frame, [0, 38, 84, 149], [1, 1.08, 1.52, 1.58], clamp);
	const translateX = interpolate(frame, [0, 38, 84, 149], [0, -1, -5.5, -5.5], clamp);
	const translateY = interpolate(frame, [0, 38, 84, 149], [0, -1, -3.5, -3.5], clamp);
	const warning = interpolate(frame, [55, 82, 110, 149], [0, 0, 1, 0.72], clamp);
	const ringScale = interpolate(frame, [82, 112, 149], [0.7, 1.18, 0.9], clamp);

	return (
		<AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#172a35'}}>
			<MapCamera src="bg_europe_1914.png" scale={scale} translateX={translateX} translateY={translateY}>
				<svg viewBox="0 0 100 100" preserveAspectRatio="none" style={fullFrame}>
					<ellipse
						cx="61"
						cy="58"
						rx="7"
						ry="6"
						fill="rgba(236, 45, 32, 0.32)"
						opacity={warning}
					/>
					<ellipse
						cx="61"
						cy="58"
						rx={9 * ringScale}
						ry={7 * ringScale}
						fill="none"
						stroke="rgba(255, 76, 45, 0.95)"
						strokeWidth="0.8"
						opacity={warning}
					/>
				</svg>
				<div
					style={{
						position: 'absolute',
						left: '53%',
						top: '64%',
						padding: '6px 12px',
						backgroundColor: 'rgba(111, 37, 31, 0.92)',
						color: '#fff3cf',
						fontSize: 20,
						fontWeight: 800,
						letterSpacing: 2,
						opacity: warning,
					}}
				>
					BALKANS
				</div>
			</MapCamera>
			<TextBlock
				frame={frame}
				start={8}
				end={140}
				title="THE BALKANS"
				secondary="EUROPE'S POWDER KEG"
				top="7%"
				fontSize={60}
			/>
		</AbsoluteFill>
	);
};

const Beat7: React.FC = () => {
	const frame = useCurrentFrame();
	const flameOpacity = interpolate(frame, [24, 38, 88, 165, 179], [0, 1, 1, 0.8, 0.72], clamp);
	const flameScale = interpolate(frame, [24, 48, 105, 165, 179], [0.45, 1, 1.16, 0.9, 0.82], clamp);
	const fuseProgress = interpolate(frame, [60, 154], [0, 1], clamp);
	const smokeOpacity = interpolate(frame, [58, 98, 179], [0, 0.42, 0.22], clamp);
	const flash = interpolate(frame, [162, 173, 179], [0, 1, 1], clamp);

	return (
		<AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#17110f'}}>
			<div
				style={{
					...fullFrame,
					background: 'radial-gradient(circle at 25% 65%, rgba(255, 113, 25, 0.18), transparent 33%), #17110f',
				}}
			/>
			<svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{...fullFrame, zIndex: 2}}>
				<path d="M 17 74 C 30 69, 38 76, 49 69 S 70 57, 90 61" fill="none" stroke="#503629" strokeWidth="1.4" />
				<path
					d="M 17 74 C 30 69, 38 76, 49 69 S 70 57, 90 61"
					fill="none"
					stroke="#f27b27"
					strokeWidth="1.15"
					pathLength="1000"
					strokeDasharray="1000"
					strokeDashoffset={1000 * (1 - fuseProgress)}
				/>
				<line x1="11" y1="78" x2="22" y2="72" stroke="#b17c4c" strokeWidth="1.1" />
				<circle cx="22" cy="72" r="2.3" fill="#ca4b22" />
				<circle cx="22" cy="72" r="1.2" fill="#ffd36e" opacity={flameOpacity} />
			</svg>
			<div
				style={{
					position: 'absolute',
					left: '18%',
					top: '53%',
					width: '9%',
					height: '18%',
					borderRadius: '50% 50% 45% 45%',
					background: 'radial-gradient(ellipse at 50% 75%, #fff7b0 0%, #ffbb32 28%, #f04a1b 58%, transparent 75%)',
					scale: flameScale,
					opacity: flameOpacity,
					rotate: '-12deg',
					zIndex: 3,
				}}
			/>
			<div
				style={{
					position: 'absolute',
					left: '21%',
					top: '43%',
					width: '5%',
					height: '11%',
					borderRadius: '50%',
					background: 'radial-gradient(circle, rgba(215, 215, 198, 0.35), transparent 70%)',
					opacity: smokeOpacity,
					translate: `0px ${interpolate(frame, [58, 179], [0, -52], clamp)}px`,
					scale: interpolate(frame, [58, 179], [0.6, 1.45], clamp),
					zIndex: 3,
				}}
			/>
			<TextBlock
				frame={frame}
				start={60}
				end={160}
				title="IT ONLY NEEDED"
				secondary="A SPARK."
				top="8%"
				fontSize={58}
			/>
			<div
				style={{
					...fullFrame,
					background: 'radial-gradient(circle at 70% 60%, #fff9d8, #ff8a21 18%, rgba(248, 75, 18, 0.18) 42%, transparent 72%)',
					opacity: flash,
					zIndex: 5,
				}}
			/>
		</AbsoluteFill>
	);
};

export const SC01: React.FC = () => (
	<AbsoluteFill style={{backgroundColor: '#05070b'}}>
		<Sequence durationInFrames={120} layout="none">
			<Beat1 />
		</Sequence>
		<Sequence from={120} durationInFrames={120} layout="none">
			<Beat2 />
		</Sequence>
		<Sequence from={240} durationInFrames={150} layout="none">
			<Beat3 />
		</Sequence>
		<Sequence from={390} durationInFrames={180} layout="none">
			<Beat4 />
		</Sequence>
		<Sequence from={570} durationInFrames={150} layout="none">
			<Beat5 />
		</Sequence>
		<Sequence from={720} durationInFrames={150} layout="none">
			<Beat6 />
		</Sequence>
		<Sequence from={870} durationInFrames={180} layout="none">
			<Beat7 />
		</Sequence>
	</AbsoluteFill>
);
