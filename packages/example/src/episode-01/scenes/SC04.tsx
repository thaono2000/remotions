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

const Headline: React.FC<{
	children: React.ReactNode;
	opacity: number;
	style?: React.CSSProperties;
}> = ({children, opacity, style}) => (
	<div
		style={{
			position: 'absolute',
			zIndex: 5,
			fontFamily: 'Georgia, serif',
			fontWeight: 700,
			lineHeight: 1.08,
			textShadow: '0 3px 14px rgba(0,0,0,.82)',
			opacity,
			...style,
		}}
	>
		{children}
	</div>
);

const EuropeBridge: React.FC<{frame: number}> = ({frame}) => {
	const opening = interpolate(frame, [0, 12, 42, 66], [0.58, 1, 1, 0], clamp);
	const closing = interpolate(frame, [1020, 1035, 1050, 1305], [0, 0.35, 1, 1], clamp);
	const isClosing = frame >= 1020;
	const scale = isClosing
		? interpolate(frame, [1020, 1140, 1305], [1, 1.03, 1.03], clamp)
		: interpolate(frame, [0, 51, 66], [1.03, 1.03, 0.96], clamp);
	const darkness = isClosing
		? 0.12
		: interpolate(frame, [0, 14, 42, 66], [0.5, 0.22, 0.22, 0], clamp);

	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				overflow: 'hidden',
				zIndex: isClosing ? 1 : 4,
				opacity: Math.max(opening, closing),
			}}
		>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					transform: `scale(${scale})`,
					transformOrigin: isClosing ? '58% 62%' : 'center center',
				}}
			>
				<Img
					src={staticFile('assets/bg_euro_map_new.png')}
					style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}}
					alt=""
				/>
				<div
					style={{
						position: 'absolute',
						inset: 0,
						backgroundColor: `rgba(4,12,18,${darkness})`,
					}}
				/>
			</div>
		</div>
	);
};

const ImperialTable: React.FC<{frame: number}> = ({frame}) => {
	const opening = interpolate(frame, [42, 54, 87, 120], [0, 1, 1, 0], clamp);
	const competition = interpolate(frame, [585, 600, 1020, 1050], [0, 1, 1, 0], clamp);
	const opacity = Math.max(opening, competition);
	const scale =
		frame < 585
			? interpolate(frame, [42, 54, 87, 120], [1.08, 1.04, 1, 0.98], clamp)
			: interpolate(
					frame,
					[585, 630, 696, 840, 900, 1110, 1140],
					[1.72, 1.68, 1.68, 1, 1, 1, 0.92],
					clamp,
				);
	const isCompetition = frame >= 585;

	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				overflow: 'hidden',
				zIndex: 3,
				opacity,
			}}
		>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					transform: `scale(${scale})`,
					transformOrigin: isCompetition ? '42% 8%' : 'center center',
				}}
			>
				<Img
					src={staticFile('assets/scene_p1_05_imperialism_colonies.png')}
					style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}}
					alt=""
				/>
			</div>
		</div>
	);
};

const BritainDockyard: React.FC<{frame: number}> = ({frame}) => {
	const opacity = interpolate(frame, [108, 135, 345, 390], [0, 1, 1, 0], clamp);
	const scale = interpolate(frame, [108, 390], [1.025, 1.075], clamp);
	const actorOpacity = interpolate(frame, [180, 222, 294, 309], [0, 1, 1, 0], clamp);
	const actorX = interpolate(frame, [180, 222], [-90, 0], clamp);

	return (
		<div style={{position: 'absolute', inset: 0, overflow: 'hidden', opacity}}>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					transform: `translateX(-${interpolate(frame, [108, 390], [0, 64], clamp)}px) scale(${scale})`,
				}}
			>
				<Img
					src={staticFile('assets/bg_london_dockyard.png')}
					style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}}
					alt=""
				/>
				<div
					style={{
						position: 'absolute',
						inset: 0,
						background:
							'linear-gradient(180deg, rgba(9,16,21,.2), rgba(9,16,21,0) 48%, rgba(9,16,21,.12))',
					}}
				/>
			</div>
			<div
				style={{
					position: 'absolute',
					left: 96,
					bottom: 5,
					width: 410,
					height: 44,
					borderRadius: '50%',
					background:
						'radial-gradient(ellipse, rgba(0,0,0,.5), rgba(0,0,0,0) 70%)',
					opacity: actorOpacity,
				}}
			/>
			<Img
				src={staticFile('assets/british_wwi_officer_meme_character.png')}
				style={{
					position: 'absolute',
					left: 82,
					bottom: 10,
					height: '56%',
					width: 'auto',
					objectFit: 'contain',
					opacity: actorOpacity,
					transform: `translateX(${actorX}px)`,
				}}
				alt=""
			/>
		</div>
	);
};

const FranceEmpireBeat: React.FC<{frame: number}> = ({frame}) => {
	const opacity = interpolate(frame, [345, 390, 585, 600], [0, 1, 1, 0], clamp);
	const titleBandOpacity = interpolate(
		frame,
		[390, 420, 585, 600],
		[0, 1, 1, 0],
		clamp,
	);
	const actorOpacity = interpolate(frame, [450, 480, 567, 585], [0, 1, 1, 0], clamp);
	const actorX = interpolate(frame, [450, 480], [-48, 0], clamp);
	const scale = interpolate(frame, [405, 540, 567], [1.67, 1.67, 1.7], clamp);
	const contextDimOpacity = interpolate(
		frame,
		[480, 492, 567, 582],
		[0, 0.075, 0.075, 0],
		clamp,
	);
	const frenchFlags = [
		{left: '29.43%', top: '70.88%', startFrame: 480},
		{left: '45.45%', top: '59.94%', startFrame: 510},
	] as const;

	return (
		<div style={{position: 'absolute', inset: 0, overflow: 'hidden', opacity}}>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					transform: `scale(${scale})`,
					transformOrigin: 'center bottom',
				}}
			>
				<Img
					src={staticFile('assets/scene_p1_05_imperialism_colonies.png')}
					style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}}
					alt=""
				/>
				<div
					style={{
						position: 'absolute',
						inset: 0,
						backgroundColor: '#091117',
						opacity: contextDimOpacity,
					}}
				/>
				{frenchFlags.map(({left, top, startFrame}) => {
		const markerOpacity = interpolate(
			frame,
			[startFrame, startFrame + 6, 567, 582],
			[0, 1, 1, 0],
						clamp,
					);
					const markerScale = interpolate(
						frame,
						[startFrame, startFrame + 12],
						[0.85, 1.08],
						clamp,
					);

					return (
						<div
							key={startFrame}
							style={{
								position: 'absolute',
								left,
								top,
								width: 32,
								height: 32,
								boxSizing: 'border-box',
								border: '2px solid rgba(245, 239, 224, 0.95)',
								borderRadius: '50%',
								backgroundColor: 'rgba(74, 121, 173, 0.16)',
								boxShadow: '0 0 10px rgba(69, 130, 195, 0.42)',
								opacity: markerOpacity,
								transform: `translate(-50%, -50%) scale(${markerScale})`,
								pointerEvents: 'none',
							}}
						/>
					);
				})}
			</div>
			<div
				style={{
					position: 'absolute',
					inset: '0 0 auto',
					height: 232,
					background: '#091117',
					opacity: titleBandOpacity,
				}}
			/>
			<div
				style={{
					position: 'absolute',
					left: 28,
					bottom: 2,
					width: 340,
					height: 32,
					borderRadius: '50%',
					background:
						'radial-gradient(ellipse, rgba(0,0,0,.5), rgba(0,0,0,0) 70%)',
					opacity: actorOpacity,
				}}
			/>
			<Img
				src={staticFile('assets/french_talk.png')}
				style={{
					position: 'absolute',
					left: 44,
					bottom: 8,
					height: '42%',
					width: 'auto',
					objectFit: 'contain',
					opacity: actorOpacity,
					transform: `translateX(${actorX}px)`,
				}}
				alt=""
			/>
		</div>
	);
};

const BeatTitles: React.FC<{frame: number}> = ({frame}) => {
	const intro = interpolate(frame, [0, 12, 48, 66], [0, 1, 1, 0], clamp);
	const britain = interpolate(frame, [156, 180, 294, 309], [0, 1, 1, 0], clamp);
	const france = interpolate(frame, [417, 447, 567, 582], [0, 1, 1, 0], clamp);
	const germany = interpolate(frame, [630, 660, 696, 711], [0, 1, 1, 0], clamp);
	const global = interpolate(frame, [900, 930, 1005, 1020], [0, 1, 1, 0], clamp);
	const handoff = interpolate(frame, [1140, 1170, 1304, 1305], [0, 1, 1, 1], clamp);

	return (
		<>
			<Headline
				opacity={intro}
				style={{top: 46, left: 72, right: 72, textAlign: 'center', fontSize: 58, color: '#f0b462'}}
			>
				I — IMPERIALISM
				<div style={{fontFamily: 'Arial, sans-serif', fontSize: 21, marginTop: 12, color: '#f3ead9'}}>
					Rivalry reached beyond Europe.
				</div>
			</Headline>
			<Headline
				opacity={britain}
				style={{top: 64, left: 72, right: 72, textAlign: 'right', fontSize: 56, color: '#f3ead9'}}
			>
				BRITAIN'S GLOBAL REACH
			</Headline>
			<Headline
				opacity={france}
				style={{top: 84, left: 70, right: 70, textAlign: 'center', fontSize: 50, color: '#f3ead9'}}
			>
				FRANCE — ANOTHER GLOBAL EMPIRE
			</Headline>
			<Headline
				opacity={germany}
				style={{top: 24, left: 48, width: 700, textAlign: 'left', fontSize: 42, color: '#f3ead9', textShadow: '0 2px 4px rgba(0,0,0,.95), 0 0 12px rgba(0,0,0,.75)'}}
			>
				GERMANY ARRIVED LATE.
			</Headline>
			<Headline
				opacity={global}
				style={{bottom: 18, left: 50, right: 50, textAlign: 'center', fontSize: 46, color: '#f5ead5'}}
			>
				COMPETITION WENT GLOBAL.
			</Headline>
			<Headline
				opacity={handoff}
				style={{top: 48, left: 60, right: 60, textAlign: 'center', fontSize: 58, color: '#f0b462'}}
			>
				N — NATIONALISM
				<div style={{fontFamily: 'Arial, sans-serif', fontSize: 20, marginTop: 10, color: '#f3ead9'}}>
					NEXT: THE BALKANS
				</div>
			</Headline>
		</>
	);
};

const MainRail: React.FC<{frame: number}> = ({frame}) => {
	const opening = interpolate(frame, [0, 10, 54, 72], [1, 1, 1, 0], clamp);
	const handoff = interpolate(frame, [1140, 1170, 1304, 1305], [0, 1, 1, 1], clamp);
	const opacity = Math.max(opening, handoff);
	const showHandoff = frame >= 1140;

	return (
		<div
			style={{
				position: 'absolute',
				zIndex: 6,
				left: 0,
				right: 0,
				bottom: 42,
				opacity,
				textAlign: 'center',
				fontFamily: 'Georgia, serif',
				fontSize: 76,
				fontWeight: 700,
				letterSpacing: 8,
				textShadow: '0 5px 18px rgba(0,0,0,.9)',
			}}
		>
			<span style={{color: '#707d83'}}>M</span>
			<span style={{color: '#707d83'}}>A</span>
			<span style={{color: showHandoff ? '#707d83' : '#f0b462'}}>I</span>
			<span style={{color: showHandoff ? '#f0b462' : '#707d83'}}>N</span>
			<div
				style={{
					position: 'absolute',
					top: 88,
					left: 0,
					right: 0,
					fontFamily: 'Arial, sans-serif',
					fontSize: 18,
					letterSpacing: 2.5,
					color: '#f0b462',
					textShadow: '0 2px 10px rgba(0,0,0,.9)',
				}}
			>
				{showHandoff ? 'N — NATIONALISM NEXT' : 'I — IMPERIALISM'}
			</div>
		</div>
	);
};

export const SC04: React.FC = () => {
	const frame = useCurrentFrame();

	return (
		<AbsoluteFill style={{backgroundColor: '#091117'}}>
			{((frame >= 42 && frame < 120) || (frame >= 585 && frame < 1050)) && (
				<ImperialTable frame={frame} />
			)}
				{(frame < 66 || frame >= 1020) && <EuropeBridge frame={frame} />}
				{frame >= 108 && frame < 390 && <BritainDockyard frame={frame} />}
				{frame >= 345 && frame < 600 && <FranceEmpireBeat frame={frame} />}
			<BeatTitles frame={frame} />
			<MainRail frame={frame} />
		</AbsoluteFill>
	);
};
