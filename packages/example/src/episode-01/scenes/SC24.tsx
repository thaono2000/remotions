import React from 'react';
import {
	AbsoluteFill,
	Easing,
	Img,
	interpolate,
	staticFile,
	useCurrentFrame,
} from 'remotion';

const OPENING_HOLD_FRAMES = 12;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const fullFrame: React.CSSProperties = {
	position: 'absolute',
	inset: 0,
	width: '100%',
	height: '100%',
};
const asset = (name: string) => staticFile(`assets/${name}`);

const stages = [
	{
		kicker: 'JANUARY 1917',
		title: 'BERLIN SENDS A SECRET OFFER',
		support: 'A PROPOSAL FROM GERMANY TO MEXICO',
	},
	{
		kicker: 'THE CONDITION',
		title: 'IF THE U.S. ENTERED THE WAR',
		support: 'MEXICO SHOULD JOIN GERMANY',
	},
	{
		kicker: 'THE MESSAGE IS EXPOSED',
		title: 'BRITISH INTELLIGENCE INTERCEPTS IT',
		support: 'CODEBREAKERS DECODE THE TELEGRAM',
	},
	{
		kicker: '24 FEBRUARY 1917',
		title: 'BRITAIN SHARES IT WITH WASHINGTON',
		support: 'THE DECODED MESSAGE REACHES THE U.S.',
	},
	{
		kicker: 'THE NEWS GOES PUBLIC',
		title: 'ANGER TOWARD GERMANY GROWS',
		support: 'THE OFFER REACHES THE AMERICAN PUBLIC',
	},
	{
		kicker: 'A DIPLOMATIC GAMBLE BACKFIRES',
		title: 'NEUTRALITY IS HARDER TO HOLD',
		support: 'A DECISION DRAWS CLOSER',
	},
];

const stageStarts = [0, 170, 488, 613, 747, 891];

export const SC24: React.FC = () => {
	const frame = useCurrentFrame();
	const sceneFrame = Math.max(0, frame - OPENING_HOLD_FRAMES);
	const stage =
		sceneFrame < 170
			? 0
			: sceneFrame < 488
				? 1
				: sceneFrame < 613
					? 2
					: sceneFrame < 747
						? 3
						: sceneFrame < 891
							? 4
							: 5;
	const copy = stages[stage];
	const stageFade =
		stage === 0
			? 1
			: interpolate(
					sceneFrame,
					[stageStarts[stage], stageStarts[stage] + 10],
					[0, 1],
					clamp,
				);
	const cardSettle = interpolate(sceneFrame, [0, 30, 170], [28, 0, -5], {
		...clamp,
		easing: Easing.out(Easing.cubic),
	});
	const cardLeft = interpolate(
		sceneFrame,
		[0, 488, 613, 747],
		[102, 102, 108, 108],
		clamp,
	);
	const cardTop = interpolate(
		sceneFrame,
		[0, 170, 488, 613, 747],
		[278, 278, 226, 334, 334],
		clamp,
	);
	const cardWidth = interpolate(
		sceneFrame,
		[0, 170, 488, 613, 747],
		[620, 620, 780, 620, 620],
		clamp,
	);
	const cityScale = interpolate(sceneFrame, [0, 488, 747, 891], [1.035, 1.06, 1.09, 1.09], clamp);
	const cityPan = interpolate(sceneFrame, [0, 488, 747, 891], [0, -18, -54, -54], clamp);
	const routeProgress = interpolate(sceneFrame, [38, 76], [0, 1], clamp);
	const routeOpacity = interpolate(sceneFrame, [613, 624], [1, 0], clamp);
	const washingtonProgress = interpolate(sceneFrame, [622, 655], [0, 1], clamp);
	const characterTravel = interpolate(sceneFrame, [680, 740], [300, 0], {
		...clamp,
		easing: Easing.out(Easing.cubic),
	});
	const panelLeft = interpolate(sceneFrame, [640, 680], [720, 690], clamp);
	const panelWidth = interpolate(sceneFrame, [640, 680], [1050, 540], clamp);
	const territoryOpacity = interpolate(
		sceneFrame,
		[188, 202, 480, 487],
		[0, 1, 1, 0],
		clamp,
	);
	const closingTitleProgress = interpolate(
		sceneFrame,
		[912, 928],
		[0, 1],
		clamp,
	);
	const closingSupportProgress = interpolate(
		sceneFrame,
		[940, 956],
		[0, 1],
		clamp,
	);
	const interceptionOpacity = interpolate(
		sceneFrame,
		[492, 504, 594, 610],
		[0, 1, 1, 0],
		clamp,
	);
	const interceptionStampScale = interpolate(
		sceneFrame,
		[488, 500, 510],
		[1.3, 0.96, 1],
		clamp,
	);
	const interceptionStampY = interpolate(sceneFrame, [488, 504], [-22, 0], clamp);
	const deliveryOpacity = interpolate(
		sceneFrame,
		[624, 640, 725, 742],
		[0, 1, 1, 0],
		clamp,
	);

	return (
		<AbsoluteFill style={{backgroundColor: '#16232a', overflow: 'hidden'}}>
			<Img
				alt=""
				src={asset('bg_berlin_1914.png')}
				style={{
					...fullFrame,
					objectFit: 'cover',
					transform: `translateX(${cityPan}px) scale(${cityScale})`,
					transformOrigin: 'center center',
				}}
			/>
			<div
				style={{
					...fullFrame,
					background:
					'linear-gradient(90deg, rgba(7,14,20,.58), rgba(7,14,20,.34) 52%, rgba(7,14,20,.44)), linear-gradient(0deg, rgba(5,10,15,.22), transparent 65%)',
				}}
			/>
			<div
				style={{
					...fullFrame,
					background:
						'radial-gradient(ellipse at 50% 42%, rgba(77,91,91,.12), transparent 68%), repeating-linear-gradient(0deg, rgba(231,216,180,.018) 0px, rgba(231,216,180,.018) 1px, transparent 1px, transparent 7px)',
				}}
			/>
			<>
					<div
						style={{
							position: 'absolute',
							left: 112,
							top: 76,
							color: '#e8d8b5',
							fontFamily: 'Arial, sans-serif',
							fontSize: 27,
							fontWeight: 700,
							letterSpacing: 5,
						}}
					>
						THE ZIMMERMANN TELEGRAM
					</div>
					<div
						style={{
							position: 'absolute',
							left: 112,
							top: 127,
							width: 1696,
							height: 2,
							background: 'rgba(218,199,156,.28)',
						}}
					/>

					<div
						style={{
							position: 'absolute',
						left: cardLeft,
						top: cardTop + cardSettle,
						width: cardWidth,
							filter: 'drop-shadow(0 24px 28px rgba(0,0,0,.38))',
						}}
					>
						<Img
							alt="Blank secret telegram card marked Berlin, 1917"
							src={asset('prop_zimmermann_telegram.png')}
							style={{display: 'block', width: '100%', height: 'auto'}}
						/>
					</div>
			</>

			<div
				style={{
					position: 'absolute',
					left: 730,
					top: 204,
					width: 1050,
					height: 238,
					opacity: stage < 3 ? 1 : routeOpacity,
				}}
			>
				<svg viewBox="0 0 1050 238" width="1050" height="238">
					<defs>
						<marker
							id="sc24-route-arrow"
							markerWidth="12"
							markerHeight="12"
							refX="10"
							refY="6"
							orient="auto"
						>
							<path d="M 0 0 L 12 6 L 0 12 z" fill="#d9c69b" />
						</marker>
					</defs>
					<line
						x1="225"
						y1="106"
						x2="820"
						y2="106"
						stroke="#d9c69b"
						strokeWidth="4"
						strokeDasharray="595"
						strokeDashoffset={595 * (1 - routeProgress)}
						markerEnd={
							routeProgress > 0.98 ? 'url(#sc24-route-arrow)' : undefined
						}
					/>
					<circle
						cx="218"
						cy="106"
						r="15"
						fill="#b74e42"
						stroke="#eadbb9"
						strokeWidth="4"
					/>
					<circle
						cx="829"
						cy="106"
						r="15"
						fill="#d9c69b"
						stroke="#17242a"
						strokeWidth="4"
					/>
					<text
						x="218"
						y="54"
						textAnchor="middle"
						fill="#f1e5c9"
						fontFamily="Arial, sans-serif"
						fontSize="24"
						fontWeight="800"
						letterSpacing="3"
					>
						BERLIN
					</text>
					<text
						x="829"
						y="54"
						textAnchor="middle"
						fill="#f1e5c9"
						fontFamily="Arial, sans-serif"
						fontSize="24"
						fontWeight="800"
						letterSpacing="3"
					>
						MEXICO
					</text>
					<text
						x="218"
						y="166"
						textAnchor="middle"
						fill="#bcb6a5"
						fontFamily="Arial, sans-serif"
						fontSize="17"
						letterSpacing="2"
					>
						SENDER
					</text>
					<text
						x="829"
						y="166"
						textAnchor="middle"
						fill="#bcb6a5"
						fontFamily="Arial, sans-serif"
						fontSize="17"
						letterSpacing="2"
					>
						PROPOSED PARTNER
					</text>
				</svg>
			</div>

			<div
				style={{
					position: 'absolute',
					left: panelLeft,
					top: 492,
					width: panelWidth,
					opacity: stageFade,
				}}
			>
				<div
					style={{
						color: '#d5aa68',
						fontFamily: 'Arial, sans-serif',
						fontSize: 23,
						fontWeight: 800,
						letterSpacing: 4,
						marginBottom: 18,
					}}
				>
					{copy.kicker}
				</div>
				<div
					style={{
						color: '#f2e8d2',
						fontFamily: 'Arial, sans-serif',
						fontSize: stage >= 4 ? 50 : 48,
						fontWeight: 900,
						lineHeight: 1.12,
						letterSpacing: 1,
						maxWidth: '100%',
						textShadow: '0 3px 10px rgba(0,0,0,.32)',
						opacity: stage === 5 ? closingTitleProgress : 1,
						transform:
							stage === 5
								? `translateY(${interpolate(sceneFrame, [912, 928], [10, 0], clamp)}px)`
								: undefined,
					}}
				>
					{copy.title}
				</div>
				<div
					style={{
						color: '#c9c3b3',
						fontFamily: 'Arial, sans-serif',
						fontSize: stage >= 4 ? 25 : 27,
						fontWeight: 600,
						letterSpacing: 1.4,
						lineHeight: 1.4,
						marginTop: 24,
						opacity: stage === 5 ? closingSupportProgress : 1,
						transform:
							stage === 5
								? `translateY(${interpolate(sceneFrame, [940, 956], [8, 0], clamp)}px)`
								: undefined,
					}}
				>
					{copy.support}
				</div>
			</div>

			{stage === 1 ? (
				<div
					style={{
						position: 'absolute',
						left: 730,
						top: 722,
						width: 1010,
						opacity: territoryOpacity,
					}}
				>
					<div
						style={{
							color: '#b8b4a8',
							fontFamily: 'Arial, sans-serif',
							fontSize: 24,
							fontWeight: 700,
							letterSpacing: 2.2,
							marginBottom: 16,
						}}
					>
						IN RETURN: FINANCIAL AID + TERRITORIAL CLAIMS TO
					</div>
					<div style={{display: 'flex', alignItems: 'center', gap: 20}}>
						{['TEXAS', 'NEW MEXICO', 'ARIZONA'].map((territory, index) => {
							const revealStart = 206 + index * 90;
							const revealEnd = revealStart + 14;
							const settled = sceneFrame >= revealEnd;
							const revealProgress = interpolate(
								sceneFrame,
								[revealStart, revealEnd],
								[0, 1],
								clamp,
							);
							const revealOffset = interpolate(
								sceneFrame,
								[revealStart, revealEnd],
								[10, 0],
								clamp,
							);

							return (
								<div
									key={territory}
									style={{
										border: '1px solid rgba(213,170,104,.65)',
										backgroundColor: 'rgba(183,78,66,.15)',
										padding: '14px 22px',
										color: '#f0dfbd',
										fontFamily: 'Arial, sans-serif',
										fontSize: 24,
										fontWeight: 800,
										letterSpacing: 1.6,
										opacity: settled ? 1 : revealProgress,
										transform: `translateY(${settled ? 0 : revealOffset}px)`,
									}}
								>
									{territory}
								</div>
							);
						})}
					</div>
				</div>
			) : null}

			{stage === 2 ? (
				<div
					style={{
						position: 'absolute',
						left: 350,
						top: 540 + interceptionStampY,
						padding: '12px 17px',
						border: '3px solid #b74e42',
						color: '#f1ddd0',
						backgroundColor: 'rgba(37,27,27,.92)',
						fontFamily: 'Arial, sans-serif',
						fontSize: 20,
						fontWeight: 900,
						letterSpacing: 2,
						transform: `rotate(-5deg) scale(${interceptionStampScale})`,
						opacity: interceptionOpacity,
					}}
				>
					INTERCEPTED · DECODED
				</div>
			) : null}

			{stage === 3 ? (
				<div
					style={{
						position: 'absolute',
						left: 760,
						top: 322,
						width: 975,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						color: '#f1e5c9',
						fontFamily: 'Arial, sans-serif',
						fontSize: 22,
						fontWeight: 800,
						letterSpacing: 3,
						opacity: deliveryOpacity,
					}}
				>
					<span>BRITAIN</span>
					<svg width="620" height="50" viewBox="0 0 620 50">
						<defs>
							<marker
								id="sc24-delivery-arrow"
								markerWidth="12"
								markerHeight="12"
								refX="10"
								refY="6"
								orient="auto"
							>
								<path d="M 0 0 L 12 6 L 0 12 z" fill="#d9c69b" />
							</marker>
						</defs>
						<line
							x1="0"
							y1="25"
							x2={620 * washingtonProgress}
							y2="25"
							stroke="#d9c69b"
							strokeWidth="4"
							markerEnd="url(#sc24-delivery-arrow)"
						/>
					</svg>
					<span>WASHINGTON</span>
				</div>
			) : null}

			{stage >= 3 ? (
				<>
					<div
						style={{
							position: 'absolute',
							left: 1250,
							bottom: 28,
							width: 610,
							height: 36,
							borderRadius: '50%',
							background:
								'radial-gradient(ellipse, rgba(0,0,0,.48), transparent 72%)',
							transform: 'translateX(' + characterTravel + 'px)',
						}}
					/>
					<Img
						alt="Uncle Sam reacting to the revealed telegram"
						src={asset('stern_uncle_sam_cartoon_character.png')}
						style={{
							position: 'absolute',
							left: 1230,
							bottom: 18,
							width: 620,
							height: 828,
							objectFit: 'contain',
							objectPosition: 'bottom center',
							transform: 'translateX(' + characterTravel + 'px)',
						}}
					/>
				</>
			) : null}

		</AbsoluteFill>
	);
};
