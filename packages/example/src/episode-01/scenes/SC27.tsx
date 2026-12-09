import React from 'react';
import {
	AbsoluteFill,
	Easing,
	Img,
	interpolate,
	staticFile,
	useCurrentFrame,
} from 'remotion';

const DURATION = 1600;
const clamp = {
	extrapolateLeft: 'clamp',
	extrapolateRight: 'clamp',
} as const;
const asset = (name: string) => staticFile(`assets/${name}`);

const GroundedActor: React.FC<{
	src: string;
	left: number;
	bottom: number;
	width: number;
	height: number;
	opacity: number;
	translateX: number;
	translateY: number;
	scale: number;
}> = ({
	src,
	left,
	bottom,
	width,
	height,
	opacity,
	translateX,
	translateY,
	scale,
}) => (
	<div
		style={{
			position: 'absolute',
			left,
			bottom,
			width,
			height,
			opacity,
			transform: `translate(${translateX}px, ${translateY}px) scale(${scale})`,
			transformOrigin: 'bottom center',
		}}
	>
		<div
			style={{
				position: 'absolute',
				left: '14%',
				bottom: -10,
				width: '72%',
				height: 36,
				borderRadius: '50%',
				background:
					'radial-gradient(ellipse, rgba(0,0,0,.54), rgba(0,0,0,.16) 48%, transparent 74%)',
			}}
		/>
		<Img
			alt=""
			src={asset(src)}
			style={{
				position: 'absolute',
				inset: 0,
				width: '100%',
				height: '100%',
				objectFit: 'contain',
				objectPosition: 'bottom center',
			}}
		/>
	</div>
);

const CopyPanel: React.FC<{
	eyebrow: string | null;
	title: string;
	body: string | null;
	left: number;
	top: number;
	width: number;
	opacity: number;
}> = ({eyebrow, title, body, left, top, width, opacity}) => (
	<div
		style={{
			position: 'absolute',
			left,
			top,
			width,
			padding: '20px 26px 22px',
			borderLeft: '6px solid #d8bd86',
			backgroundColor: 'rgba(12, 17, 21, .86)',
			color: '#f5eedf',
			fontFamily: 'Georgia, serif',
			textShadow: '0 2px 10px rgba(0,0,0,.38)',
			opacity,
		}}
	>
		{eyebrow ? (
			<div
				style={{
					marginBottom: 9,
					color: '#e0c48f',
					fontFamily: 'Arial, sans-serif',
					fontSize: 22,
					fontWeight: 800,
					letterSpacing: 2.1,
				}}
			>
				{eyebrow}
			</div>
		) : null}
		<div
			style={{
				fontSize: 46,
				fontWeight: 700,
				lineHeight: 1.08,
				letterSpacing: 0.1,
			}}
		>
			{title}
		</div>
		{body ? (
			<div
				style={{
					marginTop: 12,
					fontFamily: 'Arial, sans-serif',
					fontSize: 29,
					fontWeight: 600,
					lineHeight: 1.28,
				}}
			>
			{body.split('\n').map((line, index) => (
				<React.Fragment key={index}>
					{index > 0 ? <br /> : null}
					{line}
				</React.Fragment>
			))}
			</div>
		) : null}
	</div>
);

const EvidencePanel: React.FC<{
	eyebrow: string;
	title: string;
	opacity: number;
	children: React.ReactNode;
}> = ({eyebrow, title, opacity, children}) => (
	<div
		style={{
			position: 'absolute',
			left: 84,
			top: 92,
			width: 1080,
			boxSizing: 'border-box',
			padding: '24px 30px 28px',
			border: '1px solid rgba(216,189,134,.48)',
			borderLeft: '7px solid #d8bd86',
			background: 'linear-gradient(135deg, rgba(12,17,21,.96), rgba(24,25,24,.93))',
			boxShadow: '0 16px 42px rgba(0,0,0,.32)',
			color: '#f5eedf',
			fontFamily: 'Georgia, serif',
			textShadow: '0 2px 10px rgba(0,0,0,.38)',
			opacity,
		}}
	>
		<div
			style={{
				marginBottom: 8,
				color: '#e0c48f',
				fontFamily: 'Arial, sans-serif',
				fontSize: 22,
				fontWeight: 800,
				letterSpacing: 2.1,
			}}
		>
			{eyebrow}
		</div>
		<div style={{fontSize: 42, fontWeight: 700, lineHeight: 1.08}}>{title}</div>
		<div style={{marginTop: 22}}>{children}</div>
	</div>
);

const ClauseRow: React.FC<{
	label: string;
	result: string;
	progress: number;
}> = ({label, result, progress}) => (
	<div
		style={{
			display: 'grid',
			gridTemplateColumns: '310px 44px 1fr',
			columnGap: 10,
			alignItems: 'center',
			minHeight: 84,
			borderTop: '1px solid rgba(224,196,143,.42)',
			fontFamily: 'Arial, sans-serif',
			opacity: progress,
			transform: `translateX(${(1 - progress) * 34}px)`,
		}}
	>
		<div style={{fontSize: 27, fontWeight: 800, letterSpacing: 0.6}}>{label}</div>
		<div style={{color: '#e0c48f', fontSize: 31, fontWeight: 700}}>→</div>
		<div style={{color: '#f2dcae', fontSize: 26, fontWeight: 700, lineHeight: 1.2}}>
			{result}
		</div>
	</div>
);

const sectionOpacity = (
	frame: number,
	start: number,
	end: number,
	fadeIn = 18,
	fadeOut = 18,
) =>
	interpolate(
		frame,
		[start, start + fadeIn, end - fadeOut, end],
		[0, 1, 1, 0],
		clamp,
	);

export const SC27: React.FC = () => {
	const frame = useCurrentFrame();
	const roomScale = interpolate(
		frame,
		[0, 272, 730, 1166, 1405, DURATION - 1],
		[1, 1.025, 1.055, 1.07, 1.035, 1],
		{...clamp, easing: Easing.inOut(Easing.quad)},
	);
	const roomX = interpolate(frame, [0, 730, 1166, 1405, DURATION - 1], [0, -16, -28, -12, 0], clamp);
	const allyOpacity = interpolate(frame, [25, 58, 250, 271], [0, 1, 1, 1], clamp);
	const allyRise = interpolate(frame, [25, 70], [70, 0], {
		...clamp,
		easing: Easing.out(Easing.cubic),
	});
	const germanEnter = interpolate(frame, [272, 330], [260, 0], {
		...clamp,
		easing: Easing.out(Easing.cubic),
	});
	const germanLeft = interpolate(
		frame,
		[272, 330, 730, 1166, 1405, 1465, DURATION - 1],
		[1360, 1280, 1280, 1280, 1140, 780, 780],
		{...clamp, easing: Easing.inOut(Easing.quad)},
	);
	const germanScale = interpolate(
		frame,
		[272, 330, 1166, 1405, 1465, DURATION - 1],
		[0.9, 0.9, 0.9, 0.78, 0.48, 0.48],
		{...clamp, easing: Easing.inOut(Easing.quad)},
	);
	const germanVisible = frame >= 272 ? 1 : 0;
	const pressureVeil = interpolate(frame, [1128, 1185, 1385, 1440], [0, 0.24, 0.24, 0.06], clamp);
	const endingFocus = interpolate(frame, [1405, 1465, DURATION - 1], [0, 1, 1], clamp);
	const evidenceOpacity = interpolate(frame, [350, 366, 1388, 1405], [0, 1, 1, 0], clamp);
	const territoryRowOne = interpolate(frame, [364, 382], [0, 1], clamp);
	const territoryRowTwo = interpolate(frame, [406, 424], [0, 1], clamp);
	const territoryMapOpacity = interpolate(frame, [350, 378, 500, 512], [0, 1, 1, 0], clamp);
	const territoryMapScale = interpolate(frame, [350, 378], [0.96, 1], clamp);
	const articleDocumentIn = interpolate(frame, [730, 750, 948, 960], [0, 1, 1, 0], clamp);
	const armyFigureIn = interpolate(frame, [526, 548], [0, 1], {
		...clamp,
		easing: Easing.out(Easing.cubic),
	});
	const conscriptionIn = interpolate(frame, [568, 586], [0, 1], clamp);
	const aviationIn = interpolate(frame, [620, 638], [0, 1], clamp);
	const reparationsBillIn = interpolate(frame, [817, 838], [0, 1], clamp);
	const memoryStampIn = interpolate(frame, [970, 994], [0, 1], clamp);
	const defeatIn = interpolate(frame, [1172, 1190], [0, 1], clamp);
	const termsIn = interpolate(frame, [1204, 1222], [0, 1], clamp);
	const crisisIn = interpolate(frame, [1236, 1254], [0, 1], clamp);

	return (
		<AbsoluteFill style={{backgroundColor: '#15191b', overflow: 'hidden'}}>
			<Img
				alt=""
				src={asset('bg_versailles_room.png')}
				style={{
					position: 'absolute',
					inset: 0,
					width: '100%',
					height: '100%',
					objectFit: 'cover',
					scale: roomScale,
					translate: `${roomX}px 0px`,
					transformOrigin: 'center center',
				}}
			/>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					background:
						'linear-gradient(90deg, rgba(8,13,17,.25), transparent 68%), linear-gradient(0deg, rgba(8,12,15,.25), transparent 48%)',
				}}
			/>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					backgroundColor: '#261b18',
					opacity: pressureVeil,
				}}
			/>

			{frame < 272 ? (
				<>
					<GroundedActor
						src="british_wwi_officer_meme_character.png"
						left={350}
						bottom={92}
						width={340}
						height={460}
						opacity={allyOpacity}
						translateX={0}
						translateY={allyRise}
						scale={1}
					/>
					<GroundedActor
						src="french_idle.png"
						left={790}
						bottom={92}
						width={340}
						height={500}
						opacity={allyOpacity}
						translateX={0}
						translateY={allyRise}
						scale={1}
					/>
					<GroundedActor
						src="stern_uncle_sam_cartoon_character.png"
						left={1230}
						bottom={92}
						width={340}
						height={460}
						opacity={allyOpacity}
						translateX={0}
						translateY={allyRise}
						scale={1}
					/>
				</>
			) : null}

			{frame >= 272 ? (
				<GroundedActor
					src={frame < 1166 ? 'germany_present.png' : 'germany_angry.png'}
					left={germanLeft}
					bottom={58}
					width={540}
					height={700}
					opacity={germanVisible}
					translateX={germanEnter}
					translateY={0}
					scale={germanScale}
				/>
			) : null}

			<CopyPanel
				eyebrow="VERSAILLES — 1919"
				title="THE WINNERS SET THE TERMS"
				body="BRITAIN • FRANCE • UNITED STATES"
				left={84}
				top={72}
				width={1010}
				opacity={interpolate(frame, [12, 30, 248, 271], [0, 1, 1, 0], clamp)}
			/>
			<CopyPanel
				eyebrow=""
				title="GERMANY GETS THE BILL"
				body="Terms of the 1919 settlement"
				left={84}
				top={92}
				width={1010}
				opacity={sectionOpacity(frame, 272, 350, 16, 12)}
			/>
				{frame >= 350 && frame < 1405 ? (
					<EvidencePanel
						eyebrow={
							frame < 512
								? 'TERRITORIAL & COLONIAL TERMS'
								: frame < 730
									? 'MILITARY TERMS'
									: frame < 948
										? 'ARTICLE 231 • RESPONSIBILITY CLAUSE'
										: frame < 1166
											? 'LATER GERMAN MEMORY'
											: 'DEFEAT • IMPOSED TERMS • POLITICAL CRISIS'
						}
						title={
							frame < 512
								? 'WHAT GERMANY LOST'
								: frame < 730
									? 'FORCES RESTRICTED'
									: frame < 948
										? 'LEGAL BASIS FOR REPARATIONS'
										: frame < 1166
											? 'REMEMBERED AS “WAR GUILT”'
											: 'RESENTMENT HAD MORE THAN ONE SOURCE'
						}
						opacity={evidenceOpacity}
					>
						{frame < 512 ? (
							<div style={{display: 'flex', alignItems: 'center', gap: 20}}>
								<div
									style={{
										flex: '0 0 650px',
										padding: '8px 14px 0 0',
										background: 'rgba(230,215,182,.08)',
										borderTop: '1px solid rgba(224,196,143,.42)',
									}}
								>
									<div
										style={{
											display: 'grid',
											gridTemplateColumns: '220px 34px 1fr',
											columnGap: 8,
											padding: '0 0 12px',
											color: '#d8bd86',
											fontFamily: 'Arial, sans-serif',
											fontSize: 17,
											fontWeight: 800,
											letterSpacing: 1.1,
										}}
									>
										<div>REGION</div>
										<div />
										<div>TREATY RESULT</div>
									</div>
									<ClauseRow
										label="ALSACE–LORRAINE"
										result="RETURNED TO FRANCE"
										progress={territoryRowOne}
									/>
									<ClauseRow
										label="OVERSEAS COLONIES"
										result="PLACED UNDER LEAGUE MANDATES"
										progress={territoryRowTwo}
									/>
								</div>
								<div
									style={{
										flex: '0 0 330px',
										opacity: territoryMapOpacity,
										transform: `scale(${territoryMapScale}) rotate(0.8deg)`,
										transformOrigin: 'center center',
										background: '#e6d8b7',
										border: '3px solid rgba(30,29,26,.78)',
										boxShadow: '0 12px 22px rgba(0,0,0,.35)',
										padding: 5,
									}}
								>
									<Img
										alt="A German pamphlet map from 1919 showing territorial terms"
										src={asset('wwi_1919_german_territorial_terms_map.jpg')}
										style={{display: 'block', width: '100%', height: 290, objectFit: 'cover'}}
									/>
									<div
										style={{
											paddingTop: 5,
											color: '#27231e',
											fontFamily: 'Arial, sans-serif',
											fontSize: 14,
											fontWeight: 800,
											letterSpacing: 1,
											textAlign: 'center',
										}}
									>
										GERMAN PAMPHLET MAP · 1919
									</div>
								</div>
							</div>
						) : frame < 730 ? (
							<div>
								<div
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: 24,
										marginBottom: 8,
										opacity: armyFigureIn,
										transform: `scale(${0.94 + armyFigureIn * 0.06})`,
										transformOrigin: 'left center',
									}}
								>
									<div style={{fontSize: 106, lineHeight: 1, color: '#f2dcae', fontWeight: 700}}>
										100,000
									</div>
									<div style={{display: 'flex', alignItems: 'center', gap: 7}} aria-label="Five soldier silhouettes representing the army cap">
										{Array.from({length: 5}, (_, index) => (
											<svg key={index} width="32" height="74" viewBox="0 0 32 74" aria-hidden="true">
												<circle cx="16" cy="10" r="7" fill="#e0c48f" />
												<path d="M9 21h14l3 27h-6l-1 23h-6l-1-23H6z" fill="#e0c48f" />
											</svg>
										))}
									</div>
									<div
										style={{
											maxWidth: 260,
											fontFamily: 'Arial, sans-serif',
											fontSize: 25,
											fontWeight: 800,
											letterSpacing: 1.1,
											lineHeight: 1.2,
										}}
									>
											ARMY PERSONNEL MAXIMUM
									</div>
								</div>
								<div style={{width: 580}}>
									<ClauseRow label="CONSCRIPTION" result="ABOLISHED" progress={conscriptionIn} />
									<ClauseRow label="MILITARY AVIATION" result="PROHIBITED" progress={aviationIn} />
								</div>
							</div>
						) : frame < 948 ? (
							<div style={{display: 'flex', alignItems: 'center', gap: 18, height: 330}}>
								<div style={{flex: '0 0 380px'}}>
									<div
										style={{
											fontFamily: 'Arial, sans-serif',
											fontSize: 30,
											fontWeight: 700,
											lineHeight: 1.3,
											color: '#f5eedf',
										}}
									>
										Germany accepted responsibility for Allied losses and damage.
									</div>
									<div
										style={{
											marginTop: 24,
											paddingTop: 16,
											borderTop: '2px solid #d8bd86',
											color: '#f2dcae',
											fontFamily: 'Arial, sans-serif',
											fontSize: 26,
											fontWeight: 800,
											lineHeight: 1.3,
										}}
									>
										ARTICLE 231 ESTABLISHED THE LEGAL BASIS.
									</div>
									<div style={{marginTop: 8, fontFamily: 'Arial, sans-serif', fontSize: 23}}>
										The payment sum was set separately.
									</div>
								</div>
								<div
									style={{
										width: 300,
										height: 270,
										flexShrink: 0,
										boxSizing: 'border-box',
										padding: '20px 18px',
										background: 'linear-gradient(145deg, #e8d9b8, #cdbb96)',
										border: '2px solid rgba(48,39,30,.78)',
										boxShadow: '0 12px 22px rgba(0,0,0,.34)',
										color: '#2b2721',
										fontFamily: 'Georgia, serif',
										opacity: articleDocumentIn,
										transform: `rotate(-1.5deg) scale(${0.96 + articleDocumentIn * 0.04})`,
									}}
								>
									<div style={{fontSize: 14, fontWeight: 800, letterSpacing: 1.2}}>
										TREATY OF VERSAILLES · 1919
									</div>
									<div style={{marginTop: 12, borderTop: '1px solid #726650'}} />
									<div style={{marginTop: 16, fontSize: 28, fontWeight: 700}}>
										ARTICLE 231
									</div>
									<div style={{marginTop: 10, fontSize: 17, lineHeight: 1.25}}>
										Responsibility for Allied loss and damage established the legal basis.
									</div>
									<div
										style={{
											marginTop: 14,
											padding: '6px 8px',
											border: '2px solid #a34d3e',
											color: '#a34d3e',
											fontFamily: 'Arial, sans-serif',
											fontSize: 14,
											fontWeight: 900,
											letterSpacing: 1.2,
											textAlign: 'center',
										}}
									>
										REPARATIONS BASIS
									</div>
								</div>
								<div style={{width: 250, flexShrink: 0, opacity: reparationsBillIn, textAlign: 'center'}}>
									<div
										style={{
											marginBottom: 4,
											color: '#e0c48f',
											fontFamily: 'Arial, sans-serif',
										fontSize: 23,
											fontWeight: 800,
											letterSpacing: 1.6,
										}}
									>
										REPARATIONS
									</div>
									<Img
										alt="Illustrated reparations bill marked payment due"
										src={asset('prop_reparations_bill.png')}
										style={{width: 250, height: 188, objectFit: 'contain'}}
									/>
								</div>
							</div>
						) : frame < 1166 ? (
							<div
								style={{
									position: 'relative',
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'space-between',
									height: 320,
									padding: '0 20px 0 8px',
								}}
							>
								<div
									style={{maxWidth: 510, fontFamily: 'Arial, sans-serif', fontSize: 31, fontWeight: 700, lineHeight: 1.32}}
								>
									The responsibility clause became a symbol of Germany’s defeat and humiliation.
								</div>
								<div
									style={{
										padding: '15px 24px',
										border: '5px solid rgba(181,83,61,.9)',
										color: '#d9856c',
										fontFamily: 'Arial, sans-serif',
										fontSize: 44,
										fontWeight: 900,
										letterSpacing: 2,
										transform: `rotate(-5deg) scale(${0.92 + memoryStampIn * 0.08})`,
										opacity: memoryStampIn,
										boxShadow: '0 3px 0 rgba(0,0,0,.2)',
									}}
								>
									“WAR GUILT”
								</div>
							</div>
						) : (
							<div>
								<div style={{display: 'flex', gap: 18, alignItems: 'center', marginTop: 12}}>
									{[
										{label: 'DEFEAT', progress: defeatIn, rotation: '-2deg'},
										{label: 'IMPOSED TERMS', progress: termsIn, rotation: '1deg'},
										{label: 'POLITICAL CRISIS', progress: crisisIn, rotation: '-1deg'},
									].map(({label, progress, rotation}) => (
										<div
											key={label}
											style={{
												flex: 1,
												height: 146,
												display: 'flex',
												justifyContent: 'center',
												alignItems: 'center',
												padding: 18,
												border: '1px solid rgba(68,50,35,.75)',
												background: 'linear-gradient(145deg, #e8d9b6, #cdb98f)',
												boxShadow: '0 9px 18px rgba(0,0,0,.28)',
												color: '#2b2721',
												fontFamily: 'Arial, sans-serif',
												fontSize: 28,
												fontWeight: 900,
												letterSpacing: 1.1,
												textAlign: 'center',
												opacity: progress,
												transform: `translateY(${(1 - progress) * 24}px) rotate(${rotation})`,
											}}
										>
											{label}
										</div>
									))}
								</div>
								<div
									style={{
										marginTop: 24,
										paddingTop: 14,
										borderTop: '1px solid rgba(224,196,143,.48)',
										fontFamily: 'Arial, sans-serif',
										fontSize: 25,
										fontWeight: 600,
										lineHeight: 1.28,
									}}
								>
									The treaty mattered, but it was not the only force shaping Germany’s future.
								</div>
							</div>
						)}
					</EvidencePanel>
				) : null}
			<CopyPanel
				eyebrow=""
				title="THE TREATY SHAPED THE PEACE"
				body="It did not, by itself, determine what came next."
				left={84}
				top={92}
				width={1100}
				opacity={endingFocus}
			/>
		</AbsoluteFill>
	);
};
