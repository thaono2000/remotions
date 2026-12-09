import React from 'react';
import {
	AbsoluteFill,
	Img,
	Sequence,
	interpolate,
	staticFile,
	useCurrentFrame,
} from 'remotion';

type MainLetter = 'M' | 'A' | 'I' | 'N';
const asset = (name: string) => staticFile(`assets/${name}`);
const clamp = {
	extrapolateLeft: 'clamp' as const,
	extrapolateRight: 'clamp' as const,
};

const fade = (frame: number, start: number, end: number) => ({
	opacity: interpolate(
		frame,
		[start, start + 16, end - 16, end],
		[0, 1, 1, 0],
		clamp,
	),
	transform: `translateY(${interpolate(frame, [start, start + 16], [18, 0], clamp)}px)`,
});

const reveal = (frame: number, start: number, duration = 20) => ({
	opacity: interpolate(frame, [start, start + duration], [0, 1], clamp),
	transform: `translateY(${interpolate(frame, [start, start + duration], [24, 0], clamp)}px)`,
});

const ImageLayer: React.FC<{
	src: string;
	zoom: number;
	opacity: number;
	translateX?: number;
}> = ({src, zoom, opacity, translateX = 0}) => (
	<Img
		src={asset(src)}
		style={{
			position: 'absolute',
			inset: 0,
			width: '100%',
			height: '100%',
			objectFit: 'cover',
			opacity,
			transform: `scale(${zoom}) translateX(${translateX}%)`,
		}}
		alt=""
	/>
);

const Vignette: React.FC<{opacity: number}> = ({opacity}) => (
	<div
		style={{
			position: 'absolute',
			inset: 0,
			background:
				'linear-gradient(180deg, rgba(3,8,14,.78), rgba(3,8,14,.1) 45%, rgba(3,8,14,.82))',
			opacity,
		}}
	/>
);

const TopText: React.FC<{
	children: React.ReactNode;
	frame: number;
	start: number;
	end: number;
	fontSize: number;
	color?: string;
	top?: number;
}> = ({children, frame, start, end, fontSize, color = '#f1e8d5', top = 72}) => (
	<div
		style={{
			position: 'absolute',
			left: 70,
			right: 70,
			top,
			...fade(frame, start, end),
			fontFamily: 'Georgia, serif',
			fontSize,
			fontWeight: 700,
			letterSpacing: 2,
			lineHeight: 1.08,
			color,
			textAlign: 'center',
			textShadow: '0 4px 18px rgba(0,0,0,.78)',
		}}
	>
		{children}
	</div>
);

const ContactShadow: React.FC<{
	width: number;
	opacity: number;
	offsetX: number;
}> = ({width, opacity, offsetX}) => (
	<div
		style={{
			position: 'absolute',
			left: `calc(50% + ${offsetX}px)`,
			bottom: -4,
			width,
			height: 24,
			transform: 'translateX(-50%)',
			borderRadius: '50%',
			background:
				'radial-gradient(ellipse, rgba(0,0,0,.52) 0%, rgba(0,0,0,.22) 48%, transparent 75%)',
			opacity,
		}}
	/>
);

const GroundedCharacter: React.FC<{
	src: string;
	frame: number;
	left: number;
	width: number;
	bottom: number;
	entrance: number;
	label: string | null;
	labelStart: number;
	shadowOffsetX: number;
	flip?: boolean;
}> = ({
	src,
	frame,
	left,
	width,
	bottom,
	entrance,
	label,
	labelStart,
	shadowOffsetX,
	flip = false,
}) => {
	const motion = interpolate(frame, [entrance, entrance + 24], [38, 0], clamp);
	const opacity = interpolate(frame, [entrance, entrance + 18], [0, 1], clamp);
	const shadowOpacity = interpolate(
		frame,
		[entrance + 10, entrance + 28],
		[0, 0.36],
		clamp,
	);
	const labelOpacity = interpolate(
		frame,
		[labelStart, labelStart + 14],
		[0, 1],
		clamp,
	);
	return (
		<div
			style={{
				position: 'absolute',
				left: `${left}%`,
				bottom,
				width,
				opacity,
				transform: `translateX(-50%) translateY(${motion}px)`,
				zIndex: 3,
			}}
		>
			<ContactShadow
				width={width * 0.48}
				opacity={shadowOpacity}
				offsetX={shadowOffsetX}
			/>
			<Img
				src={asset(src)}
				style={{
					width: '100%',
					height: 'auto',
					display: 'block',
					transform: flip ? 'scaleX(-1)' : undefined,
				}}
				alt=""
			/>
			{label !== null ? (
				<div
					style={{
						position: 'absolute',
						left: '50%',
						bottom: 'calc(100% + 18px)',
						transform: 'translateX(-50%)',
						opacity: labelOpacity,
						padding: '7px 16px',
						whiteSpace: 'nowrap',
						fontFamily: 'Arial, sans-serif',
						fontSize: 22,
						fontWeight: 800,
						letterSpacing: 3,
						color: '#fff0c9',
						backgroundColor: 'rgba(8,15,22,.9)',
						border: '1px solid rgba(255,240,201,.55)',
					}}
				>
					{label}
				</div>
			) : null}
		</div>
	);
};

const MainFramework: React.FC<{frame: number}> = ({frame}) => {
	const exitOpacity = interpolate(frame, [243, 269], [1, 0], clamp);
	const items: Array<[MainLetter, string]> = [
		['M', 'Militarism'],
		['A', 'Alliances'],
		['I', 'Imperialism'],
		['N', 'Nationalism'],
	];
	return (
		<div
			style={{
				position: 'absolute',
				inset: 0,
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
			}}
		>
			<div
				style={{
					...reveal(frame, 54, 16),
					marginTop: 235,
					display: 'flex',
					gap: 78,
					fontFamily: 'Georgia, serif',
					fontSize: 132,
					fontWeight: 700,
					letterSpacing: 12,
					color: '#f1e8d5',
					textShadow: '0 6px 24px rgba(0,0,0,.82)',
				}}
			>
				{items.map(([letter]) => (
					<span key={letter} style={{color: '#f1e8d5'}}>
						{letter}
					</span>
				))}
			</div>
			<div
				style={{
					...reveal(frame, 96, 12),
					opacity: interpolate(frame, [96, 108], [0, 1], clamp) * exitOpacity,
					marginTop: 5,
					fontFamily: 'Arial, sans-serif',
					fontSize: 32,
					letterSpacing: 4,
					color: '#cfc3ad',
				}}
			>
				FOUR MAJOR CAUSES OF WWI
			</div>
			<div style={{marginTop: 42, width: 780, opacity: exitOpacity}}>
				{items.map(([letter, meaning], index) => {
					const start = 132 + index * 18;
					return (
						<div
							key={letter}
							style={{
								...reveal(frame, start, 12),
								display: 'flex',
								gap: 20,
								marginBottom: 8,
								fontFamily: 'Arial, sans-serif',
								fontSize: 40,
								fontWeight: 700,
								letterSpacing: 2,
								color: '#e8deca',
							}}
						>
							<span
								style={{
									width: 42,
									color: '#e1a45e',
								}}
							>
								{letter}
							</span>
							<span style={{fontWeight: 400}}>— {meaning}</span>
						</div>
					);
				})}
			</div>
		</div>
	);
};

const Beat1: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{backgroundColor: '#080e15'}}>
			<ImageLayer
				src="bg_euro_map_1914_verified.png"
				zoom={interpolate(frame, [0, 269], [1.05, 1.01], clamp)}
				opacity={0.76}
			/>
			<Vignette opacity={1} />
			<div
				style={{
					position: 'absolute',
					left: 70,
					right: 70,
					top: 100,
					opacity: interpolate(frame, [0, 8, 46, 54], [0, 1, 1, 0], clamp),
					fontFamily: 'Georgia, serif',
					fontSize: 43,
					fontWeight: 700,
					letterSpacing: 2,
					lineHeight: 1.08,
					color: '#f1e8d5',
					textAlign: 'center',
					textShadow: '0 4px 18px rgba(0,0,0,.78)',
				}}
			>
				WHY WAS EUROPE READY FOR WAR?
			</div>
			<MainFramework frame={frame} />
		</AbsoluteFill>
	);
};

const Beat2: React.FC = () => {
	const frame = useCurrentFrame();
	const mShift = interpolate(frame, [30, 66], [0, 265], clamp);
	const mScale = interpolate(frame, [30, 66], [1, 1.55], clamp);
	const berlinOpacity = interpolate(frame, [105, 145], [0, 1], clamp);
	return (
		<AbsoluteFill style={{backgroundColor: '#0b1118'}}>
			<ImageLayer
				src="bg_euro_map_1914_verified.png"
				zoom={interpolate(frame, [0, 389], [1.01, 1.02], clamp)}
				opacity={1 - berlinOpacity}
			/>
			<ImageLayer
				src="bg_berlin_1914.png"
				zoom={interpolate(frame, [105, 300, 389], [1.04, 1.015, 1.04], clamp)}
				opacity={berlinOpacity}
			/>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					background:
						'radial-gradient(ellipse at 52% 43%, rgba(184,193,193,.18), transparent 33%), radial-gradient(ellipse at 70% 40%, rgba(170,181,183,.12), transparent 28%)',
					opacity: interpolate(frame, [234, 270, 389], [0, 0.55, 0.72], clamp),
					transform: `translate(${interpolate(frame, [234, 389], [0, 12], clamp)}px, ${interpolate(frame, [234, 389], [0, -8], clamp)}px)`,
					pointerEvents: 'none',
				}}
			/>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					background:
						'linear-gradient(180deg, rgba(4,9,14,.45), rgba(4,9,14,.06) 42%, rgba(4,9,14,.88) 100%)',
				}}
			/>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					opacity: interpolate(frame, [66, 72], [1, 0], clamp),
				}}
			>
				<div
					style={{
						marginTop: 235,
						display: 'flex',
						gap: 78,
						fontFamily: 'Georgia, serif',
						fontSize: 132,
						fontWeight: 700,
						letterSpacing: 12,
						color: '#f1e8d5',
						textShadow: '0 6px 24px rgba(0,0,0,.82)',
					}}
				>
					<span
						style={{
							color: '#e1a45e',
							transform: `translateX(${mShift}px) scale(${mScale})`,
							transformOrigin: 'center center',
						}}
					>
						M
					</span>
					{(['A', 'I', 'N'] as const).map((letter) => (
						<span
							key={letter}
							style={{
								opacity: interpolate(frame, [30, 66], [1, 0], clamp),
							}}
						>
							{letter}
						</span>
					))}
				</div>
			</div>
			<div
				style={{
					position: 'absolute',
					left: 0,
					right: 0,
					top: 278,
					opacity: interpolate(frame, [72, 84, 160, 180], [0, 1, 1, 0], clamp),
					fontFamily: 'Georgia, serif',
					fontSize: interpolate(frame, [72, 90], [110, 82], clamp),
					fontWeight: 700,
					letterSpacing: 3,
					color: '#f1e8d5',
					textAlign: 'center',
					textShadow: '0 5px 18px rgba(0,0,0,.8)',
				}}
			>
				MILITARISM
			</div>
			<TopText frame={frame} start={300} end={390} fontSize={60}>
				EUROPE WAS ARMING ITSELF.
			</TopText>
			<div
				style={{
					position: 'absolute',
					left: 0,
					right: 0,
					bottom: 0,
					height: 210,
					background: 'linear-gradient(180deg, transparent, rgba(8,12,14,.48))',
				}}
			/>
			<GroundedCharacter
				src="marching_wwi_tommy_soldier.png"
				frame={frame}
				left={40}
				width={410}
				bottom={52}
				entrance={150}
				label={null}
				labelStart={0}
				shadowOffsetX={-28}
			/>
		</AbsoluteFill>
	);
};

const NavalLabel: React.FC<{
	children: React.ReactNode;
	frame: number;
	start: number;
	centerX: number;
}> = ({children, frame, start, centerX}) => (
	<div
		style={{
			position: 'absolute',
			top: '19%',
			left: `${centerX}%`,
			...reveal(frame, start, 16),
			transform: 'translateX(-50%)',
			padding: '8px 18px',
			fontFamily: 'Arial, sans-serif',
			fontSize: 25,
			fontWeight: 800,
			letterSpacing: 4,
			color: '#fff0c9',
			backgroundColor: 'rgba(8,15,22,.88)',
			border: '1px solid rgba(255,240,201,.58)',
		}}
	>
		{children}
	</div>
);

const NavalHero: React.FC = () => {
	const frame = useCurrentFrame();
	const zoom = interpolate(
		frame,
		[0, 130, 260, 389],
		[1.02, 1.03, 1.045, 1.05],
		clamp,
	);
	const pan = interpolate(frame, [0, 130, 260, 389], [0, 0.2, -0.2, 0], clamp);
	return (
		<AbsoluteFill style={{backgroundColor: '#091017'}}>
			<div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
				<div
					style={{
						position: 'absolute',
						inset: '-3%',
						transform: `scale(${zoom}) translateX(${pan}%)`,
					}}
				>
					<Img
						src={asset('scene_p1_03_militarism_naval_rivalry.png')}
						style={{
							width: '100%',
							height: '100%',
							objectFit: 'cover',
							display: 'block',
						}}
						alt=""
					/>
					<NavalLabel frame={frame} start={28} centerX={32}>
						BRITAIN
					</NavalLabel>
					<NavalLabel frame={frame} start={44} centerX={70}>
						GERMANY
					</NavalLabel>
					<div
						style={{
							position: 'absolute',
							inset: 0,
							background:
								'radial-gradient(ellipse at 48% 39%, rgba(176,188,191,.1), transparent 17%)',
							opacity: interpolate(
								frame,
								[0, 130, 389],
								[0.35, 0.8, 0.45],
								clamp,
							),
							transform: `translate(${interpolate(frame, [0, 389], [0, 10], clamp)}px, ${interpolate(frame, [0, 389], [0, -12], clamp)}px)`,
							pointerEvents: 'none',
						}}
					/>
				</div>
				<div
					style={{
						position: 'absolute',
						inset: 0,
						background:
							'linear-gradient(180deg, rgba(3,11,17,.73), rgba(3,11,17,.05) 47%, rgba(3,11,17,.88))',
					}}
				/>
			</div>
			<TopText frame={frame} start={270} end={390} fontSize={70} top={78}>
				THE NAVAL ARMS RACE
			</TopText>
		</AbsoluteFill>
	);
};

export type SC02CountryId = 'GBR' | 'FRA' | 'DEU' | 'RUS' | 'AHU' | 'ITA';

const verifiedMapPoint = (x: number, y: number): readonly [number, number] => [
	Math.round((x / 1672) * 1920),
	Math.round((y / 941) * 1080),
];

type SC02Country = {
	id: SC02CountryId;
	name: string;
	mask: string;
	label: readonly [number, number];
	group: 'entente' | 'central';
	groupColor: string;
};

export const SC02_COUNTRIES: readonly SC02Country[] = [
	{
		id: 'GBR',
		name: 'BRITAIN',
		mask: 'britain',
		label: verifiedMapPoint(312, 480),
		group: 'entente',
		groupColor: '#6395bb',
	},
	{
		id: 'FRA',
		name: 'FRANCE',
		mask: 'france',
		label: verifiedMapPoint(352, 628),
		group: 'entente',
		groupColor: '#6395bb',
	},
	{
		id: 'DEU',
		name: 'GERMANY',
		mask: 'germany',
		label: verifiedMapPoint(507, 550),
		group: 'central',
		groupColor: '#cf795a',
	},
	{
		id: 'RUS',
		name: 'RUSSIA',
		mask: 'russia',
		label: verifiedMapPoint(1191, 277),
		group: 'entente',
		groupColor: '#6395bb',
	},
	{
		id: 'AHU',
		name: 'AUSTRIA-HUNGARY',
		mask: 'austria-hungary',
		label: verifiedMapPoint(658, 630),
		group: 'central',
		groupColor: '#cf795a',
	},
	{
		id: 'ITA',
		name: 'ITALY',
		mask: 'italy',
		label: verifiedMapPoint(560, 735),
		group: 'central',
		groupColor: '#cf795a',
	},
];

const SC02_HIGHLIGHTS: Readonly<
	Record<SC02CountryId, readonly [number, number]>
> = {
	GBR: [36, 68],
	FRA: [68, 100],
	DEU: [100, 132],
	RUS: [132, 164],
	AHU: [164, 196],
	ITA: [196, 228],
};

const ITALY_INTRO_START_FRAME = 196;
const ALLIANCE_SECTION_START_FRAME = 228;
const ENTENTE_START_FRAME = 258;
const RESET_START_FRAME = 378;
const PRE_WAR_ALLIANCE_START_FRAME = 408;
const BOTH_BLOCS_START_FRAME = 528;
const HANDOFF_START_FRAME = 648;
const ALLIANCES_START_FRAME = 672;
const BEAT5_DURATION_IN_FRAMES = 708;

type AlliancePhase =
	| 'intro'
	| 'italy-intro'
	| 'entente'
	| 'reset'
	| 'alliance'
	| 'both'
	| 'handoff';

const getAlliancePhase = (frame: number): AlliancePhase => {
	if (frame < ITALY_INTRO_START_FRAME) return 'intro';
	if (frame < ALLIANCE_SECTION_START_FRAME) return 'italy-intro';
	if (frame < ENTENTE_START_FRAME) return 'intro';
	if (frame < RESET_START_FRAME) return 'entente';
	if (frame < PRE_WAR_ALLIANCE_START_FRAME) return 'reset';
	if (frame < BOTH_BLOCS_START_FRAME) return 'alliance';
	if (frame < HANDOFF_START_FRAME) return 'both';
	return 'handoff';
};

const MapWorld: React.FC<{frame: number}> = ({frame}) => {
	const overviewOpacity = interpolate(
		frame,
		[0, 8, 28, 36],
		[0.1, 0.22, 0.22, 0],
		clamp,
	);
	const groupedOverviewOpacity = interpolate(
		frame,
		[ALLIANCE_SECTION_START_FRAME, 240, 288, 300],
		[0, 0.62, 0.62, 0],
		clamp,
	);
	const legacyEntenteOpacity = interpolate(
		frame,
		[282, 294, 354, 366],
		[0, 1, 1, 0],
		clamp,
	);
	const legacyCentralOpacity = interpolate(
		frame,
		[342, 354, 414, 426],
		[0, 1, 1, 0],
		clamp,
	);
	const legacyBothGroupsOpacity = interpolate(
		frame,
		[402, 414, 516, 528],
		[0, 1, 1, 0],
		clamp,
	);
	const legacyBothGroupTintOpacity = 0.26;
	const alliancePhase = getAlliancePhase(frame);
	const ententeSectionOpacity = interpolate(
		frame,
		[
			ENTENTE_START_FRAME,
			ENTENTE_START_FRAME + 6,
			RESET_START_FRAME - 6,
			RESET_START_FRAME,
		],
		[0, 1, 1, 0],
		clamp,
	);
	const centralSectionOpacity = interpolate(
		frame,
		[
			PRE_WAR_ALLIANCE_START_FRAME,
			PRE_WAR_ALLIANCE_START_FRAME + 6,
			BOTH_BLOCS_START_FRAME - 6,
			BOTH_BLOCS_START_FRAME,
		],
		[0, 1, 1, 0],
		clamp,
	);
	const bothSectionOpacity = interpolate(
		frame,
		[
			BOTH_BLOCS_START_FRAME,
			BOTH_BLOCS_START_FRAME + 6,
			HANDOFF_START_FRAME - 12,
			HANDOFF_START_FRAME,
		],
		[0, 1, 1, 0],
		clamp,
	);
	const handoffBackdropOpacity = interpolate(
		frame,
		[HANDOFF_START_FRAME, HANDOFF_START_FRAME + 12],
		[0, 0.62],
		clamp,
	);
	const italyQualifierOpacity =
		alliancePhase === 'alliance'
			? centralSectionOpacity
			: alliancePhase === 'both' || alliancePhase === 'handoff'
				? bothSectionOpacity
				: 0;

	return (
		<div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					transform: 'scale(1)',
				}}
			>
				<Img
					src={asset('bg_euro_map_1914_verified.png')}
					style={{
						width: '100%',
						height: '100%',
						objectFit: 'cover',
						display: 'block',
					}}
					alt=""
				/>
				<div
					style={{
						position: 'absolute',
						inset: 0,
						background:
							'linear-gradient(180deg, rgba(5,13,19,.48), rgba(5,13,19,.1) 50%, rgba(5,13,19,.8))',
					}}
				/>
				<Vignette opacity={0.68} />
				{SC02_COUNTRIES.map((country) => {
					const [highlightStart, highlightEnd] = SC02_HIGHLIGHTS[country.id];
					const isEntente = country.group === 'entente';
					const activeOpacity = interpolate(
						frame,
						[
							highlightStart,
							highlightStart + 5,
							highlightEnd - 5,
							highlightEnd,
						],
						[0, 0.26, 0.26, 0],
						clamp,
					);
					const legacyFillOpacity = Math.max(
						overviewOpacity,
						activeOpacity,
						groupedOverviewOpacity * 0.42,
						legacyEntenteOpacity * (isEntente ? 0.26 : 0.04),
						legacyCentralOpacity * (isEntente ? 0.04 : 0.26),
						legacyBothGroupsOpacity * legacyBothGroupTintOpacity,
					);
					const isActiveAllianceGroup =
						(alliancePhase === 'entente' && isEntente) ||
						(alliancePhase === 'alliance' && !isEntente);
					const isItaly = country.id === 'ITA';
					const allianceFillOpacity =
						alliancePhase === 'entente'
							? ententeSectionOpacity *
								(isEntente ? 0.32 : isItaly ? 0.08 : 0.12)
							: alliancePhase === 'alliance'
								? centralSectionOpacity *
									(isEntente ? 0.12 : isItaly ? 0.16 : 0.32)
								: alliancePhase === 'both' || alliancePhase === 'handoff'
									? bothSectionOpacity * (isItaly ? 0.14 : 0.32)
									: 0;
					const fillOpacity =
						frame < ALLIANCE_SECTION_START_FRAME
							? legacyFillOpacity
							: allianceFillOpacity;
					const pulse =
						frame < ALLIANCE_SECTION_START_FRAME
							? 0.96 +
								Math.sin((frame - highlightStart) * (Math.PI / 18)) * 0.04
							: isActiveAllianceGroup
								? 0.98 + Math.sin(frame * (Math.PI / 45)) * 0.02
								: 1;

					return (
						<div
							key={country.id}
							style={{
								position: 'absolute',
								inset: 0,
								backgroundColor: country.groupColor,
								WebkitMaskImage: `url(${asset(`sc02-country-masks/${country.mask}.png`)})`,
								maskImage: `url(${asset(`sc02-country-masks/${country.mask}.png`)})`,
								WebkitMaskRepeat: 'no-repeat',
								maskRepeat: 'no-repeat',
								WebkitMaskSize: '100% 100%',
								maskSize: '100% 100%',
								WebkitMaskPosition: 'center',
								maskPosition: 'center',
								opacity: fillOpacity * pulse,
								pointerEvents: 'none',
							}}
						/>
					);
				})}
				<svg
					viewBox="0 0 1920 1080"
					preserveAspectRatio="none"
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
					}}
				>
					{SC02_COUNTRIES.map((country) => {
						const [highlightStart, highlightEnd] = SC02_HIGHLIGHTS[country.id];
						const activeLabelOpacity = interpolate(
							frame,
							[
								highlightStart + 5,
								highlightStart + 10,
								highlightEnd - 6,
								highlightEnd,
							],
							[0, 1, 1, 0],
							clamp,
						);
						const allianceLabelOpacity =
							alliancePhase === 'entente' && country.group === 'entente'
								? ententeSectionOpacity
								: alliancePhase === 'alliance' && country.group === 'central'
									? centralSectionOpacity
									: alliancePhase === 'both' || alliancePhase === 'handoff'
										? bothSectionOpacity
										: 0;
						const labelOpacity =
							frame < ALLIANCE_SECTION_START_FRAME
								? activeLabelOpacity
								: allianceLabelOpacity;
						const labelFill =
							frame >= ALLIANCE_SECTION_START_FRAME
								? country.id === 'ITA'
									? '#f5c987'
									: country.group === 'entente'
										? '#d7edff'
										: '#ffd9c7'
								: '#f7ecd7';

						return (
							<g key={country.id}>
								{country.id === 'AHU' ? (
									<text
										x={country.label[0]}
										y={country.label[1] - 18}
										textAnchor="middle"
										fill={labelFill}
										stroke="#091117"
										strokeWidth="7"
										paintOrder="stroke"
										fontFamily="Arial, sans-serif"
										fontSize={19}
										fontWeight="700"
										letterSpacing="1.5"
										opacity={labelOpacity}
									>
										<tspan x={country.label[0]} dy="0">
											AUSTRIA-
										</tspan>
										<tspan x={country.label[0]} dy="24">
											HUNGARY
										</tspan>
									</text>
								) : (
									<text
										x={country.label[0]}
										y={country.label[1]}
										textAnchor="middle"
										fill={labelFill}
										stroke="#091117"
										strokeWidth="7"
										paintOrder="stroke"
										fontFamily="Arial, sans-serif"
										fontSize={25}
										fontWeight="700"
										letterSpacing="1.5"
										opacity={labelOpacity}
									>
										{country.name}
									</text>
								)}
							</g>
						);
					})}
					<text
						x={verifiedMapPoint(560, 735)[0]}
						y={verifiedMapPoint(560, 735)[1] + 52}
						textAnchor="middle"
						fill="#f5c987"
						stroke="#091117"
						strokeWidth="5"
						paintOrder="stroke"
						fontFamily="Arial, sans-serif"
						fontSize="16"
						fontWeight="700"
						letterSpacing="0.8"
						opacity={italyQualifierOpacity}
					>
						ITALY — NEUTRAL IN 1914
					</text>
				</svg>
				<div
					style={{
						position: 'absolute',
						inset: 0,
						backgroundColor: 'rgba(5, 9, 12, 0.34)',
						opacity: handoffBackdropOpacity,
						pointerEvents: 'none',
					}}
				/>
			</div>
		</div>
	);
};

const AllianceHeading: React.FC<{frame: number}> = ({frame}) => {
	if (frame < ALLIANCE_SECTION_START_FRAME) return null;

	const introOpacity = interpolate(
		frame,
		[
			ALLIANCE_SECTION_START_FRAME,
			ALLIANCE_SECTION_START_FRAME + 1,
			252,
			ENTENTE_START_FRAME,
		],
		[1, 1, 1, 0],
		clamp,
	);
	const ententeOpacity = interpolate(
		frame,
		[
			ENTENTE_START_FRAME,
			ENTENTE_START_FRAME + 6,
			RESET_START_FRAME - 6,
			RESET_START_FRAME,
		],
		[0, 1, 1, 0],
		clamp,
	);
	const allianceOpacity = interpolate(
		frame,
		[
			PRE_WAR_ALLIANCE_START_FRAME,
			PRE_WAR_ALLIANCE_START_FRAME + 6,
			BOTH_BLOCS_START_FRAME - 6,
			BOTH_BLOCS_START_FRAME,
		],
		[0, 1, 1, 0],
		clamp,
	);
	const bothOpacity = interpolate(
		frame,
		[
			BOTH_BLOCS_START_FRAME,
			BOTH_BLOCS_START_FRAME + 6,
			HANDOFF_START_FRAME - 12,
			HANDOFF_START_FRAME,
		],
		[0, 1, 1, 0],
		clamp,
	);
	const commonStyle: React.CSSProperties = {
		position: 'absolute',
		left: 70,
		right: 70,
		top: 58,
		fontFamily: 'Georgia, serif',
		fontWeight: 700,
		textAlign: 'center',
		color: '#f1e8d5',
		textShadow: '0 4px 18px rgba(0,0,0,.82)',
	};
	const supportStyle: React.CSSProperties = {
		marginTop: 10,
		fontFamily: 'Arial, sans-serif',
		fontSize: 23,
		fontWeight: 700,
		letterSpacing: 1.2,
		color: '#f1e8d5',
	};

	return (
		<>
			<div style={{...commonStyle, fontSize: 48, opacity: introOpacity}}>
				Europe was divided into rival alliances
			</div>
			<div style={{...commonStyle, fontSize: 54, opacity: ententeOpacity}}>
				<div style={{color: '#bfe5ff'}}>TRIPLE ENTENTE</div>
				<div style={supportStyle}>Britain • France • Russia</div>
			</div>
			<div style={{...commonStyle, fontSize: 54, opacity: allianceOpacity}}>
				<div style={{color: '#ffd0bb'}}>PRE-WAR TRIPLE ALLIANCE</div>
				<div style={supportStyle}>Germany • Austria-Hungary • Italy</div>
			</div>
			<div style={{...commonStyle, fontSize: 39, opacity: bothOpacity}}>
				<div>
					<span style={{color: '#bfe5ff'}}>TRIPLE ENTENTE</span>
					<span style={{color: '#f1e8d5'}}> &nbsp;VS&nbsp; </span>
					<span style={{color: '#ffd0bb'}}>PRE-WAR TRIPLE ALLIANCE</span>
				</div>
				<div style={supportStyle}>Italy — neutral in 1914.</div>
			</div>
		</>
	);
};

const MainHandoff: React.FC<{frame: number}> = ({frame}) => {
	const isAlliancesPhase = frame >= ALLIANCES_START_FRAME;
	const activeMainLetter = isAlliancesPhase ? 'A' : 'M';
	const mainStatusText = isAlliancesPhase
		? 'A — ALLIANCES'
		: 'M — MILITARISM COMPLETE';
	const mCaptionOpacity = interpolate(
		frame,
		[
			HANDOFF_START_FRAME,
			HANDOFF_START_FRAME + 6,
			ALLIANCES_START_FRAME - 6,
			ALLIANCES_START_FRAME,
		],
		[0, 1, 1, 0],
		clamp,
	);

	return (
		<div
			style={{
				position: 'absolute',
				left: 0,
				right: 0,
				bottom: 72,
				opacity: interpolate(
					frame,
					[
						HANDOFF_START_FRAME,
						HANDOFF_START_FRAME + 6,
						ALLIANCES_START_FRAME + 30,
						BEAT5_DURATION_IN_FRAMES,
					],
					[0, 1, 1, 0],
					clamp,
				),
				display: 'flex',
				justifyContent: 'center',
				alignItems: 'center',
				gap: 56,
				fontFamily: 'Georgia, serif',
				fontSize: 78,
				fontWeight: 700,
				letterSpacing: 7,
				textShadow: '0 5px 18px rgba(0,0,0,.82)',
			}}
		>
			<span
				style={{
					color: activeMainLetter === 'M' ? '#e1a45e' : '#7f8d93',
					borderBottom: `2px solid ${activeMainLetter === 'M' ? '#e1a45e' : '#7f8d93'}`,
					opacity: interpolate(
						frame,
						[540, 558, ALLIANCES_START_FRAME],
						[1, 0.82, 0.45],
						clamp,
					),
				}}
			>
				M
			</span>
			<span
				style={{
					color: activeMainLetter === 'A' ? '#f0b462' : '#7f8d93',
					transform: `scale(${interpolate(frame, [ALLIANCES_START_FRAME, ALLIANCES_START_FRAME + 9], [1, 1.14], clamp)})`,
					textShadow:
						activeMainLetter === 'A' ? '0 0 24px rgba(240,180,98,.75)' : 'none',
				}}
			>
				A
			</span>
			<span style={{color: '#7f8d93'}}>I</span>
			<span style={{color: '#7f8d93'}}>N</span>
			<div
				style={{
					position: 'absolute',
					top: 94,
					left: 0,
					right: 0,
					textAlign: 'center',
					fontFamily: 'Arial, sans-serif',
					fontSize: 19,
					height: 24,
					fontWeight: 700,
					letterSpacing: 3,
					lineHeight: '24px',
					color: '#f0b462',
					opacity: 1,
					textShadow: '0 2px 10px rgba(0,0,0,.9)',
				}}
			>
				<span
					style={{
						position: 'absolute',
						inset: 0,
						opacity: isAlliancesPhase ? 1 : mCaptionOpacity,
					}}
				>
					{mainStatusText}
				</span>
			</div>
		</div>
	);
};

const Beat5: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{backgroundColor: '#091117'}}>
			<MapWorld frame={frame} />
			<div
				style={{
					position: 'absolute',
					left: 70,
					right: 70,
					top: 72,
					opacity:
						frame < ALLIANCE_SECTION_START_FRAME
							? interpolate(frame, [0, 6, 42, 48], [1, 1, 1, 0], clamp)
							: 0,
					transform: 'translateY(0px)',
					fontFamily: 'Georgia, serif',
					fontSize: 59,
					fontWeight: 700,
					letterSpacing: 2,
					lineHeight: 1.08,
					color: '#f1e8d5',
					textAlign: 'center',
					textShadow: '0 4px 18px rgba(0,0,0,.78)',
				}}
			>
				EUROPE WAS PREPARING FOR WAR.
			</div>
			<AllianceHeading frame={frame} />
			<MainHandoff frame={frame} />
		</AbsoluteFill>
	);
};

export const SC02: React.FC = () => (
	<AbsoluteFill style={{backgroundColor: '#080c10'}}>
		<Sequence durationInFrames={270} layout="none">
			<Beat1 />
		</Sequence>
		<Sequence from={270} durationInFrames={390} layout="none">
			<Beat2 />
		</Sequence>
		<Sequence from={660} durationInFrames={390} layout="none">
			<NavalHero />
		</Sequence>
		<Sequence
			from={1050}
			durationInFrames={BEAT5_DURATION_IN_FRAMES}
			layout="none"
		>
			<Beat5 />
		</Sequence>
	</AbsoluteFill>
);
