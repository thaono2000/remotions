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

const MAP_WIDTH = 1672;
const MAP_HEIGHT = 941;

const mapPoint = (x: number, y: number): readonly [number, number] => [
	Math.round((x / MAP_WIDTH) * 1920),
	Math.round((y / MAP_HEIGHT) * 1080),
];

type CountryId = 'GBR' | 'FRA' | 'DEU' | 'RUS' | 'AHU' | 'ITA';

type Country = {
	id: CountryId;
	name: string;
	mask: string;
	label: readonly [number, number];
	group: 'entente' | 'alliance';
	color: string;
};

const COUNTRIES: readonly Country[] = [
	{
		id: 'GBR',
		name: 'BRITAIN',
		mask: 'britain',
		label: mapPoint(440, 370),
		group: 'entente',
		color: '#6f9fc8',
	},
	{
		id: 'FRA',
		name: 'FRANCE',
		mask: 'france',
		label: mapPoint(430, 520),
		group: 'entente',
		color: '#6f9fc8',
	},
	{
		id: 'DEU',
		name: 'GERMANY',
		mask: 'germany',
		label: mapPoint(700, 480),
		group: 'alliance',
		color: '#c8785d',
	},
	{
		id: 'RUS',
		name: 'RUSSIA',
		mask: 'russia',
		label: mapPoint(1200, 280),
		group: 'entente',
		color: '#6f9fc8',
	},
	{
		id: 'AHU',
		name: 'AUSTRIA-HUNGARY',
		mask: 'austria-hungary',
		label: mapPoint(760, 585),
		group: 'alliance',
		color: '#c8785d',
	},
	{
		id: 'ITA',
		name: 'ITALY',
		mask: 'italy',
		label: mapPoint(700, 650),
		group: 'alliance',
		color: '#e0a66a',
	},
];

const countryFade = (frame: number, start: number, end: number, peak = 1) =>
	interpolate(
		frame,
		[start, start + 12, end - 18, end],
		[0, peak, peak, 0],
		clamp,
	);

const mapFade = (frame: number) => interpolate(frame, [0, 8], [0.86, 1], clamp);

const titleStyle: React.CSSProperties = {
	position: 'absolute',
	left: 72,
	right: 72,
	top: 50,
	fontFamily: 'Georgia, serif',
	fontWeight: 700,
	textAlign: 'center',
	textShadow: '0 4px 18px rgba(0,0,0,.86)',
};

const supportStyle: React.CSSProperties = {
	marginTop: 10,
	fontFamily: 'Arial, sans-serif',
	fontSize: 22,
	fontWeight: 700,
	letterSpacing: 1.1,
	color: '#f1e8d5',
};

const labelStyle: React.CSSProperties = {
	fontFamily: 'Arial, sans-serif',
	fontWeight: 700,
	letterSpacing: 1.4,
	paintOrder: 'stroke',
	stroke: '#091117',
	strokeWidth: 7,
};

const MapWorld: React.FC<{frame: number}> = ({frame}) => {
	const comparisonOpacity = interpolate(
		frame,
		[600, 624, 786, 810],
		[0, 1, 1, 0],
		clamp,
	);
	const crisisOpacity = interpolate(
		frame,
		[810, 828, 966, 990],
		[0, 1, 1, 0],
		clamp,
	);
	const handoffOpacity = interpolate(
		frame,
		[990, 1002, 1068, 1080],
		[0, 1, 1, 0],
		clamp,
	);
	const mapScale = interpolate(frame, [0, 990, 1080], [1, 1.015, 1.06], clamp);
	const crisisNodeOpacity = interpolate(
		frame,
		[810, 834, 966, 990],
		[0, 1, 1, 0],
		clamp,
	);
	const warmCommitmentOpacity = interpolate(
		frame,
		[828, 846, 936, 990],
		[0, 1, 1, 0],
		clamp,
	);
	const coolCommitmentOpacity = interpolate(
		frame,
		[864, 882, 966, 990],
		[0, 1, 1, 0],
		clamp,
	);
	const crisisPulse = 1 + Math.sin(frame * (Math.PI / 15)) * 0.16;

	return (
		<div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					transform: `scale(${mapScale})`,
					transformOrigin: 'center center',
					opacity: mapFade(frame),
				}}
			>
				<Img
					src={staticFile('assets/bg_euro_map_new.png')}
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
							'linear-gradient(180deg, rgba(4,12,18,.42), rgba(4,12,18,.05) 48%, rgba(4,12,18,.78))',
					}}
				/>
				<div
					style={{
						position: 'absolute',
						inset: 0,
						boxShadow: 'inset 0 0 180px rgba(0,0,0,.68)',
					}}
				/>
				{COUNTRIES.map((country) => {
					const ententeStart =
						country.id === 'GBR' ? 120 : country.id === 'FRA' ? 180 : 240;
					const allianceStart =
						country.id === 'DEU' ? 390 : country.id === 'AHU' ? 450 : 510;
					const introOpacity =
						country.group === 'entente'
							? countryFade(frame, ententeStart, 390, 0.34)
							: countryFade(
									frame,
									allianceStart,
									600,
									country.id === 'ITA' ? 0.18 : 0.34,
								);
					const comparisonTint =
						comparisonOpacity * (country.id === 'ITA' ? 0.15 : 0.3);
					const crisisTint =
						(country.group === 'alliance'
							? warmCommitmentOpacity
							: coolCommitmentOpacity) *
						(country.id === 'ITA' ? 0.13 : 0.24);
					const opacity = Math.max(introOpacity, comparisonTint, crisisTint);

					return (
						<div
							key={country.id}
							style={{
								position: 'absolute',
								inset: 0,
								backgroundColor: country.color,
								WebkitMaskImage: `url(${staticFile(`assets/sc03-country-masks/${country.mask}.png`)})`,
								maskImage: `url(${staticFile(`assets/sc03-country-masks/${country.mask}.png`)})`,
								WebkitMaskRepeat: 'no-repeat',
								maskRepeat: 'no-repeat',
								WebkitMaskSize: '100% 100%',
								maskSize: '100% 100%',
								WebkitMaskPosition: 'center',
								maskPosition: 'center',
								opacity,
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
					{crisisOpacity > 0 ? (
						<g opacity={crisisOpacity}>
							<path
								d="M 980 700 C 1070 600, 1180 430, 1379 321"
								fill="none"
								stroke="#9ed4ef"
								strokeWidth="3"
								strokeDasharray="10 13"
								opacity={0.82 * coolCommitmentOpacity}
							/>
							<path
								d="M 980 700 C 900 650, 850 590, 804 551"
								fill="none"
								stroke="#f0b695"
								strokeWidth="3"
								strokeDasharray="10 13"
								opacity={0.82 * warmCommitmentOpacity}
							/>
							<circle
								cx="980"
								cy="700"
								r={18 * crisisPulse}
								fill="none"
								stroke="#f0b695"
								strokeWidth="4"
							/>
							<circle cx="980" cy="700" r="6" fill="#f0b695" />
							<circle
								cx="804"
								cy="551"
								r="5"
								fill="#f0b695"
								opacity={warmCommitmentOpacity}
							/>
							<circle
								cx="1379"
								cy="321"
								r="5"
								fill="#9ed4ef"
								opacity={coolCommitmentOpacity}
							/>
										<text
								x="980"
								y="750"
								textAnchor="middle"
								fill="#f6d5c1"
								fontFamily="Arial, sans-serif"
								fontSize="20"
								fontWeight="700"
								letterSpacing="1.4"
								stroke="#091117"
								strokeWidth="6"
								paintOrder="stroke"
							>
								LOCAL CRISIS
							</text>
						</g>
					) : null}
					{COUNTRIES.map((country) => {
						const ententeStart =
							country.id === 'GBR' ? 120 : country.id === 'FRA' ? 180 : 240;
						const allianceStart =
							country.id === 'DEU' ? 390 : country.id === 'AHU' ? 450 : 510;
						const introOpacity =
							country.group === 'entente'
								? countryFade(frame, ententeStart + 10, 390, 1)
								: countryFade(frame, allianceStart + 10, 600, 1);
						const comparisonLabelOpacity = interpolate(
							frame,
							[600, 624, 786, 810],
							[0, 1, 1, 0],
							clamp,
						);
						const crisisLabelOpacity = interpolate(
							frame,
							[810, 828, 966, 990],
							[0, 1, 1, 0],
							clamp,
						);
						const labelOpacity =
							frame < 390
								? country.group === 'entente'
									? introOpacity
									: 0
								: frame < 600
									? country.group === 'alliance'
										? introOpacity
										: 0
									: Math.max(comparisonLabelOpacity, crisisLabelOpacity);
						const fill = country.id === 'ITA' ? '#f6ca8e' : country.color;

						return (
							<g key={country.id} opacity={labelOpacity}>
								{country.id === 'AHU' ? (
									<text
										{...labelStyle}
										x={country.label[0]}
										y={country.label[1] - 18}
										textAnchor="middle"
										fill={fill}
										fontSize="21"
										strokeWidth="6"
									>
										<tspan x={country.label[0]} dy="0">
											AUSTRIA-
										</tspan>
										<tspan x={country.label[0]} dy="25">
											HUNGARY
										</tspan>
									</text>
								) : (
									<text
										{...labelStyle}
										x={country.label[0]}
										y={country.label[1]}
										textAnchor="middle"
										fill={fill}
										fontSize="25"
									>
										{country.name}
									</text>
								)}
							</g>
						);
					})}
					<text
						x={mapPoint(700, 650)[0]}
						y={mapPoint(700, 650)[1] + 52}
						textAnchor="middle"
						fill="#ffe1a5"
						stroke="#091117"
						strokeWidth="6"
						paintOrder="stroke"
						fontFamily="Arial, sans-serif"
						fontSize="19"
						fontWeight="700"
						letterSpacing=".6"
						opacity={Math.max(
							interpolate(frame, [510, 528, 600, 620], [0, 1, 1, 0], clamp),
							comparisonOpacity,
							crisisOpacity * 0.9,
						)}
					>
						ITALY — NEUTRAL IN 1914
					</text>
				</svg>
			</div>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					backgroundColor: 'rgba(3, 8, 13, .42)',
					opacity: handoffOpacity * 0.42,
					pointerEvents: 'none',
				}}
			/>
		</div>
	);
};

const Heading: React.FC<{frame: number}> = ({frame}) => {
	const intro = interpolate(frame, [18, 30, 102, 120], [0, 1, 1, 0], clamp);
	const entente = interpolate(frame, [120, 132, 360, 390], [0, 1, 1, 0], clamp);
	const alliance = interpolate(
		frame,
		[390, 402, 570, 600],
		[0, 1, 1, 0],
		clamp,
	);
	const comparison = interpolate(
		frame,
		[600, 624, 786, 810],
		[0, 1, 1, 0],
		clamp,
	);
	const crisis = interpolate(frame, [810, 828, 966, 990], [0, 1, 1, 0], clamp);
	const handoff = interpolate(
		frame,
		[990, 1002, 1068, 1080],
		[0, 1, 1, 0],
		clamp,
	);

	return (
		<>
			<div
				style={{...titleStyle, fontSize: 64, color: '#f1e8d5', opacity: intro}}
			>
				A — ALLIANCES
				<div style={supportStyle}>
					Countries made promises to support one another.
				</div>
			</div>
			<div
				style={{
					...titleStyle,
					fontSize: 56,
					color: '#bfe5ff',
					opacity: entente,
				}}
			>
				TRIPLE ENTENTE
				<div style={supportStyle}>Britain • France • Russia</div>
			</div>
			<div
				style={{
					...titleStyle,
					fontSize: 54,
					color: '#ffd0bb',
					opacity: alliance,
				}}
			>
				TRIPLE ALLIANCE
				<div style={supportStyle}>Germany • Austria-Hungary • Italy</div>
			</div>
			<div
				style={{
					...titleStyle,
					fontSize: 49,
					color: '#f1e8d5',
					opacity: comparison,
				}}
			>
				TWO ALLIANCE SYSTEMS
				<div style={supportStyle}>
					Pre-war promises — not identical wartime action.
				</div>
			</div>
			<div
				style={{...titleStyle, fontSize: 50, color: '#f1e8d5', opacity: crisis}}
			>
				ONE CRISIS COULD PULL IN FRIENDS.
				<div style={supportStyle}>
					One local crisis activates alliance commitments.
				</div>
			</div>
			<div
				style={{
					...titleStyle,
					fontSize: 56,
					color: '#f0b462',
					opacity: handoff,
				}}
			>
				I — IMPERIALISM
				<div style={supportStyle}>The next pressure point.</div>
			</div>
		</>
	);
};

const MainHandoff: React.FC<{frame: number}> = ({frame}) => {
	const opacity = interpolate(
		frame,
		[990, 1002, 1068, 1080],
		[0, 1, 1, 0],
		clamp,
	);
	const iActive = interpolate(frame, [1020, 1038], [0, 1], clamp) > 0.5;
	const statusOpacity = interpolate(
		frame,
		[1002, 1014, 1026, 1044],
		[0, 1, 1, 0],
		clamp,
	);
	const nextStatusOpacity = interpolate(
		frame,
		[1026, 1044, 1068, 1080],
		[0, 1, 1, 0],
		clamp,
	);

	return (
		<div
			style={{
				position: 'absolute',
				left: 0,
				right: 0,
				bottom: 70,
				opacity,
				textAlign: 'center',
				fontFamily: 'Georgia, serif',
				fontSize: 78,
				fontWeight: 700,
				letterSpacing: 8,
				textShadow: '0 5px 18px rgba(0,0,0,.9)',
			}}
		>
			<span style={{color: '#707d83', opacity: iActive ? 0.36 : 1}}>M</span>
			<span
				style={{
					color: iActive ? '#7f8d93' : '#f0b462',
					opacity: iActive ? 0.45 : 1,
				}}
			>
				A
			</span>
			<span
				style={{
					color: iActive ? '#f0b462' : '#707d83',
					textShadow: iActive ? '0 0 24px rgba(240,180,98,.76)' : 'none',
				}}
			>
				I
			</span>
			<span style={{color: '#707d83'}}>N</span>
			<div
				style={{
					position: 'absolute',
					top: 94,
					left: 0,
					right: 0,
					fontFamily: 'Arial, sans-serif',
					fontSize: 19,
					letterSpacing: 2.7,
					color: '#f0b462',
					textShadow: '0 2px 10px rgba(0,0,0,.9)',
				}}
			>
				<div style={{opacity: statusOpacity}}>A — ALLIANCES COMPLETE</div>
				<div
					style={{position: 'absolute', inset: 0, opacity: nextStatusOpacity}}
				>
					I — IMPERIALISM NEXT
				</div>
			</div>
		</div>
	);
};

const OpeningContinuity: React.FC<{frame: number}> = ({frame}) => {
	const opacity = interpolate(frame, [0, 8, 30, 50], [1, 1, 1, 0], clamp);

	return (
		<div
			style={{
				position: 'absolute',
				left: 0,
				right: 0,
				bottom: 70,
				opacity,
				textAlign: 'center',
				fontFamily: 'Georgia, serif',
				fontSize: 78,
				fontWeight: 700,
				letterSpacing: 8,
				textShadow: '0 5px 18px rgba(0,0,0,.9)',
			}}
		>
			<span style={{color: '#707d83'}}>M</span>
			<span
				style={{color: '#f0b462', textShadow: '0 0 24px rgba(240,180,98,.76)'}}
			>
				A
			</span>
			<span style={{color: '#707d83'}}>I</span>
			<span style={{color: '#707d83'}}>N</span>
			<div
				style={{
					position: 'absolute',
					top: 94,
					left: 0,
					right: 0,
					fontFamily: 'Arial, sans-serif',
					fontSize: 19,
					letterSpacing: 2.7,
					color: '#f0b462',
				}}
			>
				A — ALLIANCES
			</div>
		</div>
	);
};

export const SC03: React.FC = () => {
	const frame = useCurrentFrame();

	return (
		<AbsoluteFill style={{backgroundColor: '#091117'}}>
			<MapWorld frame={frame} />
			<OpeningContinuity frame={frame} />
			<Heading frame={frame} />
			<MainHandoff frame={frame} />
		</AbsoluteFill>
	);
};
