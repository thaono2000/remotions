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

const opacityFor = (frame: number, start: number, end: number) =>
	interpolate(frame, [start, start + 12, end - 12, end], [0, 1, 1, 0], clamp);

const MapWorld: React.FC<{frame: number}> = ({frame}) => {
	const closing = frame >= 495;
	const scale = closing
		? interpolate(frame, [495, 660, 720], [1.03, 2.02, 2.38], clamp)
		: interpolate(frame, [0, 38, 78], [1.03, 1.03, 2.02], clamp);
	const translateX = closing
		? interpolate(frame, [495, 660, 720], [-33, -1141, -1372], clamp)
		: interpolate(frame, [0, 38, 78], [-33, -33, -1141], clamp);
	const translateY = closing
		? interpolate(frame, [495, 660, 720], [-20, -1036, -1293], clamp)
		: interpolate(frame, [0, 38, 78], [-20, -20, -1036], clamp);
	const opacity = closing
		? interpolate(frame, [495, 525], [0, 1], clamp)
		: interpolate(frame, [130, 150], [1, 0], clamp);
	const sarajevoOpacity = interpolate(frame, [720, 738], [0, 1], clamp);

	return (
		<div style={{position: 'absolute', inset: 0, overflow: 'hidden', opacity}}>
					<div
						style={{
							position: 'absolute',
					inset: 0,
					transform: `translate(${translateX}px, ${translateY}px) scale(${scale})`,
					transformOrigin: '0 0',
				}}
			>
				<Img
					src={asset('bg_euro_map_new.png')}
					style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}}
					alt=""
				/>
				<div
					style={{
						position: 'absolute',
						inset: 0,
						backgroundColor: 'rgba(4,12,18,.12)',
						}}
					/>
					{closing ? (
						<svg
							viewBox="0 0 1920 1080"
							preserveAspectRatio="none"
							style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}
						>
							<g opacity={sarajevoOpacity}>
								<circle cx="970" cy="777" r="6" fill="none" stroke="#f0b462" strokeWidth="1.6" />
								<circle cx="970" cy="777" r="2.8" fill="#f0b462" stroke="#091117" strokeWidth="1.2" />
								<text
									x="965"
									y="760"
									textAnchor="end"
									fill="#f3ead9"
									stroke="#091117"
									strokeWidth="6"
									paintOrder="stroke"
									fontFamily="Arial, sans-serif"
									fontSize="12"
									fontWeight="700"
									letterSpacing="1.4"
								>
									SARAJEVO
								</text>
							</g>
						</svg>
					) : null}
				</div>
		</div>
	);
};

const EditorialTitle: React.FC<{
	frame: number;
	start: number;
	end: number;
	title: string;
	support?: string;
	align?: 'left' | 'center' | 'right';
	}> = ({frame, start, end, title, support, align = 'center'}) => (
	<div
		style={{
			position: 'absolute',
			zIndex: 5,
			left: 72,
			right: 72,
			top: 56,
			opacity: opacityFor(frame, start, end),
			textAlign: align,
			fontFamily: 'Georgia, serif',
			fontSize: 52,
			fontWeight: 700,
			letterSpacing: 1.5,
			lineHeight: 1.08,
			color: '#f0b462',
			textShadow: '0 4px 18px rgba(0,0,0,.88)',
		}}
	>
		{title}
		{support ? (
			<div
				style={{
					marginTop: 10,
					fontFamily: 'Arial, sans-serif',
					fontSize: 20,
				fontWeight: 700,
				letterSpacing: 1.1,
				color: '#f3ead9',
			}}
			>
				{support}
			</div>
		) : null}
	</div>
);

const ConfrontationWorld: React.FC<{frame: number}> = ({frame}) => {
	const sceneOpacity = interpolate(frame, [132, 150, 492, 528], [0, 1, 1, 0], clamp);
	const serbiaRead = interpolate(frame, [150, 180], [0, 1], clamp);
	const austriaRead = interpolate(frame, [210, 240], [0, 1], clamp);
	const kegRead = interpolate(frame, [390, 416], [0, 1], clamp);
	const kegLift = interpolate(frame, [390, 416], [38, 0], clamp);
	const kegEmphasis = interpolate(frame, [405, 426, 474, 480], [0, 1, 1, 0], clamp);

	return (
		<AbsoluteFill style={{opacity: sceneOpacity}}>
			<Img
				src={asset('sc05_v9_supporters_candidate.png')}
				style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(.78) saturate(.88)'}}
				alt=""
			/>
			{frame >= 270 ? (
				<Img
					src={asset('sc05_v9_reaction_variant.png')}
					style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(.78) saturate(.88)'}}
					alt=""
				/>
			) : null}
			<div
				style={{
					position: 'absolute',
					inset: 0,
					background: 'linear-gradient(180deg, rgba(5,10,16,.35), rgba(5,10,16,0) 32%, rgba(5,10,16,.2))',
				}}
			/>
			<div style={{position: 'absolute', inset: '0 40% 0 0', background: 'linear-gradient(90deg, rgba(3,8,13,.45) 55%, transparent)', opacity: 1 - serbiaRead}} />
			<div style={{position: 'absolute', inset: '0 0 0 40%', background: 'linear-gradient(270deg, rgba(3,8,13,.45) 55%, transparent)', opacity: 1 - austriaRead}} />
			<div style={{position: 'absolute', left: 800 - 40 * kegEmphasis, bottom: 20, width: 300 + 80 * kegEmphasis, height: 26 + 8 * kegEmphasis, borderRadius: '50%', background: 'rgba(0,0,0,.45)', filter: 'blur(12px)', opacity: kegRead}} />
			<Img
				src={asset('sc05_v7_powder_keg_unlit.png')}
				style={{position: 'absolute', left: 800 - 40 * kegEmphasis, bottom: 18, width: 300 + 80 * kegEmphasis, height: 'auto', opacity: kegRead, transform: `translateY(${kegLift}px)`, filter: `drop-shadow(0 8px ${12 + 8 * kegEmphasis}px rgba(0,0,0,${0.5 + 0.3 * kegEmphasis}))`}}
				alt=""
			/>
		</AbsoluteFill>
	);
};

const OpeningContinuityText: React.FC<{frame: number}> = ({frame}) => {
	const opacity = interpolate(frame, [12, 20, 24, 38], [0, 1, 1, 0], clamp);

	return (
		<>
			<div
				style={{
					position: 'absolute',
					zIndex: 4,
					left: 60,
					right: 60,
					top: 48,
					opacity,
					fontFamily: 'Georgia, serif',
					fontSize: 58,
					fontWeight: 700,
					textAlign: 'center',
					color: '#f0b462',
					textShadow: '0 3px 14px rgba(0,0,0,.82)',
				}}
			>
				N — NATIONALISM
				<div
					style={{
						marginTop: 10,
						fontFamily: 'Arial, sans-serif',
						fontSize: 20,
						fontWeight: 700,
						color: '#f3ead9',
					}}
				>
					NEXT: THE BALKANS
				</div>
			</div>
			<div
				style={{
					position: 'absolute',
					zIndex: 4,
					left: 0,
					right: 0,
					bottom: 42,
					opacity,
					textAlign: 'center',
					fontFamily: 'Georgia, serif',
					fontSize: 76,
					fontWeight: 700,
					letterSpacing: 8,
					color: '#707d83',
					textShadow: '0 5px 18px rgba(0,0,0,.9)',
				}}
			>
				<span>M</span>
				<span>A</span>
				<span>I</span>
				<span style={{color: '#f0b462'}}>N</span>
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
					}}
				>
					N — NATIONALISM NEXT
				</div>
			</div>
		</>
	);
};

const CountryIdentity: React.FC<{
	frame: number;
	start: number;
	end: number;
	title: string;
	support: string;
	side: 'left' | 'right';
}> = ({frame, start, end, title, support, side}) => (
	<div
		style={{
			position: 'absolute',
			zIndex: 5,
			top: 70,
			[side]: 72,
			width: 760,
			opacity: opacityFor(frame, start, end),
			textAlign: side,
			fontFamily: 'Georgia, serif',
			fontSize: 44,
			fontWeight: 700,
			letterSpacing: 1,
			lineHeight: 1.08,
			color: '#f0b462',
			textShadow: '0 4px 18px rgba(0,0,0,.9)',
		}}
	>
		{title}
		<div
			style={{
				marginTop: 10,
				fontFamily: 'Arial, sans-serif',
				fontSize: 19,
				fontWeight: 700,
				letterSpacing: 0.8,
				color: '#f3ead9',
			}}
		>
			{support}
		</div>
	</div>
);

export const SC05: React.FC = () => {
	const frame = useCurrentFrame();
	const continuityStillOpacity = interpolate(frame, [12, 20], [1, 0], clamp);

	return (
		<AbsoluteFill style={{backgroundColor: '#091117'}}>
			{(frame < 150 || frame >= 495) && <MapWorld frame={frame} />}
			{frame < 20 ? (
				<Img
					src={staticFile('renders/preflight/SC05/SC04_final_frame.png')}
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
						objectFit: 'cover',
						opacity: continuityStillOpacity,
						zIndex: 3,
					}}
					alt=""
				/>
			) : null}
			{frame < 150 ? <OpeningContinuityText frame={frame} /> : null}
			{frame >= 132 && frame < 528 ? <ConfrontationWorld frame={frame} /> : null}
			{frame < 150 ? (
				<EditorialTitle
					frame={frame}
					start={76}
					end={148}
					title="THE BALKANS"
				/>
			) : null}
			{frame >= 150 && frame < 210 ? (
					<CountryIdentity
						frame={frame}
						start={150}
						end={210}
						title="SERBIA"
						support="GROWING SOUTH SLAV NATIONALISM"
						side="left"
				/>
			) : null}
			{frame >= 210 && frame < 270 ? (
				<CountryIdentity
					frame={frame}
					start={210}
					end={270}
					title="AUSTRIA-HUNGARY"
					support="A MULTIETHNIC EMPIRE UNDER PRESSURE"
					side="right"
				/>
			) : null}
			{frame >= 326 && frame < 390 ? (
				<EditorialTitle
					frame={frame}
					start={326}
					end={390}
					title="COMPETING NATIONAL AMBITIONS"
					support="A REGION ALREADY UNDER STRAIN"
				/>
			) : null}
		{frame >= 438 && frame < 498 ? (
			<EditorialTitle
				frame={frame}
				start={438}
				end={498}
					title="THE BALKANS — EUROPE'S POWDER KEG"
				/>
			) : null}
			{frame >= 660 ? (
				<EditorialTitle
					frame={frame}
					start={648}
					end={900}
					title="TOWARD SARAJEVO"
				/>
			) : null}
		</AbsoluteFill>
	);
};
