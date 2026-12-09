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
const DURATION = 1020;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const asset = (name: string) => staticFile(`assets/${name}`);

const fullFrame: React.CSSProperties = {
	position: 'absolute',
	inset: 0,
	width: '100%',
	height: '100%',
};

const MapWorld: React.FC<{
	readonly russiaOpacity: number;
	readonly cameraScale: number;
	readonly westwardProgress: number;
	readonly showRussiaLabel: boolean;
}> = ({russiaOpacity, cameraScale, westwardProgress, showRussiaLabel}) => (
	<div style={{...fullFrame, overflow: 'hidden'}}>
		<div
			style={{
				...fullFrame,
				transform: `scale(${cameraScale})`,
				transformOrigin: 'center center',
			}}
		>
			<Img
				alt=""
				src={asset('bg_euro_map_new.png')}
				style={{...fullFrame, objectFit: 'fill'}}
			/>
			<div
				style={{
					...fullFrame,
					background:
						'linear-gradient(180deg, rgba(5,13,19,.36), rgba(5,13,19,.04) 48%, rgba(5,13,19,.46))',
				}}
			/>
			<div
				style={{
					...fullFrame,
					backgroundColor: '#b84d42',
					WebkitMaskImage: `url(${asset('sc03-country-masks/russia.png')})`,
					maskImage: `url(${asset('sc03-country-masks/russia.png')})`,
					WebkitMaskRepeat: 'no-repeat',
					maskRepeat: 'no-repeat',
					WebkitMaskSize: '100% 100%',
					maskSize: '100% 100%',
					WebkitMaskPosition: 'center',
					maskPosition: 'center',
					opacity: russiaOpacity,
					pointerEvents: 'none',
				}}
			/>
			{showRussiaLabel || westwardProgress > 0 ? (
				<svg
					viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
					preserveAspectRatio="none"
					style={fullFrame}
				>
					{showRussiaLabel ? (
						<text
							x="1440"
							y="415"
							textAnchor="middle"
							fill="#f5eddd"
							stroke="#091117"
							strokeWidth="7"
							paintOrder="stroke"
							fontFamily="Arial, sans-serif"
							fontSize="30"
							fontWeight="800"
							letterSpacing="3"
						>
							RUSSIA
						</text>
					) : null}
					{westwardProgress > 0 ? (
						<>
							<path
								d="M 960 625 C 855 590, 760 590, 650 615"
								fill="none"
								stroke="#e6b968"
								strokeWidth="7"
								strokeLinecap="round"
								strokeDasharray="330"
								strokeDashoffset={330 * (1 - westwardProgress)}
								opacity={0.9}
							/>
							<path
								d="M 650 615 L 681 595 L 681 635 z"
								fill="#e6b968"
								opacity={interpolate(
									westwardProgress,
									[0.82, 0.96],
									[0, 0.9],
									clamp,
								)}
							/>
						</>
					) : null}
				</svg>
			) : null}
		</div>
	</div>
);

const TitleCard: React.FC<{
	readonly title: string;
	readonly kicker: string | null;
	readonly support: string | null;
	readonly opacity: number;
	readonly hideText: boolean;
}> = ({title, kicker, support, opacity, hideText}) => {
	if (hideText || opacity <= 0.001) {
		return null;
	}

	return (
		<div
			style={{
				position: 'absolute',
				left: 112,
				top: 66,
				maxWidth: 930,
				padding: '20px 30px 22px',
				backgroundColor: 'rgba(13, 21, 28, 0.84)',
				borderLeft: '7px solid #c9a568',
				color: '#f5eddd',
				fontFamily: 'Georgia, serif',
				textShadow: '0 3px 10px rgba(0,0,0,.45)',
				opacity,
			}}
		>
			{kicker === null ? null : (
				<div
					style={{
						marginBottom: 5,
						color: '#e0bd7c',
						fontFamily: 'Arial, sans-serif',
						fontSize: 25,
						fontWeight: 800,
						letterSpacing: 3,
					}}
				>
					{kicker}
				</div>
			)}
			<div
				style={{
					fontSize: 56,
					fontWeight: 700,
					letterSpacing: 1.1,
					lineHeight: 1.12,
				}}
			>
				{title}
			</div>
			{support === null ? null : (
				<div
					style={{
						marginTop: 7,
						color: '#eee5d3',
						fontFamily: 'Arial, sans-serif',
						fontSize: 26,
						fontWeight: 700,
						letterSpacing: 1.8,
					}}
				>
					{support}
				</div>
			)}
		</div>
	);
};

const RussiaOfficer: React.FC<{
	readonly frame: number;
	readonly hideText: boolean;
}> = ({frame, hideText}) => {
	const enter = interpolate(frame, [150, 184], [-88, 0], {
		...clamp,
		easing: Easing.out(Easing.cubic),
	});
	const settle = interpolate(frame, [150, 184], [0.985, 1], {
		...clamp,
		easing: Easing.out(Easing.cubic),
	});

	return (
		<div
			style={{
				position: 'absolute',
				left: 340,
				bottom: 30,
				width: 640,
				height: 850,
				translate: `${enter}px 0`,
				scale: settle * 1.14,
				transformOrigin: 'center bottom',
			}}
		>
			<div
				style={{
					position: 'absolute',
					left: '20%',
					bottom: -13,
					width: '60%',
					height: 30,
					borderRadius: '50%',
					background:
						'radial-gradient(ellipse, rgba(0,0,0,.55) 0%, rgba(0,0,0,.24) 52%, transparent 76%)',
				}}
			/>
			<Img
				alt=""
				src={asset('stoic_imperial_russian_officer_sprite.png')}
				style={{...fullFrame, objectFit: 'contain'}}
			/>
			{hideText ? null : (
				<div
					style={{
						position: 'absolute',
						top: -38,
						left: 0,
						right: 0,
						textAlign: 'center',
						opacity: interpolate(frame, [184, 198], [0, 1], clamp),
					}}
				>
					<span
						style={{
							display: 'inline-block',
							padding: '7px 15px',
							backgroundColor: 'rgba(13, 21, 28, 0.86)',
							border: '1px solid rgba(245,237,221,.55)',
							color: '#f5eddd',
							fontFamily: 'Arial, sans-serif',
							fontSize: 20,
							fontWeight: 800,
							letterSpacing: 2,
						}}
					>
						RUSSIA
					</span>
				</div>
			)}
		</div>
	);
};

const RevolutionInset: React.FC<{
	readonly frame: number;
	readonly hideText: boolean;
}> = ({frame, hideText}) => {
	const enter = interpolate(frame, [300, 328], [740, 0], {
		...clamp,
		easing: Easing.out(Easing.cubic),
	});

	return (
		<div
			style={{
				position: 'absolute',
				left: 1120,
				top: 190,
				width: 700,
				height: 700,
				border: '4px solid rgba(224, 189, 124, 0.92)',
				boxSizing: 'border-box',
				backgroundColor: '#151b20',
				boxShadow: '0 18px 50px rgba(0,0,0,.42)',
				overflow: 'hidden',
				translate: `${enter}px 0`,
			}}
		>
			<div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
				<Img
					alt=""
					src={asset('scene_p4_06_russia_revolution_exit.png')}
					style={{
						position: 'absolute',
						left: -1500,
						top: -500,
						width: 2786,
						height: 1569,
						maxWidth: 'none',
					}}
				/>
			</div>
			{hideText ? null : (
				<div
					style={{
						position: 'absolute',
						left: 0,
						right: 0,
						bottom: 0,
						minHeight: 88,
						display: 'flex',
						alignItems: 'center',
						padding: '16px 22px',
						boxSizing: 'border-box',
						backgroundColor: 'rgba(13, 21, 28, 0.9)',
						color: '#f5eddd',
						fontFamily: 'Arial, sans-serif',
						fontSize: 26,
						fontWeight: 800,
						letterSpacing: 1.5,
					}}
				>
					1917 · BOLSHEVIK REVOLUTION
				</div>
			)}
		</div>
	);
};

const GermanyOfficer: React.FC<{readonly frame: number}> = ({frame}) => {
	const enter = interpolate(frame, [810, 846], [138, 0], {
		...clamp,
		easing: Easing.out(Easing.cubic),
	});
	const settle = interpolate(frame, [810, 846], [0.985, 1], {
		...clamp,
		easing: Easing.out(Easing.cubic),
	});

	return (
		<div
			style={{
				position: 'absolute',
				left: 610,
				bottom: 28,
				width: 580,
				height: 730,
				transform: `translateX(${enter}px) scaleX(-1) scale(${settle * 1.14})`,
				transformOrigin: 'center bottom',
			}}
		>
			<div
				style={{
					position: 'absolute',
					left: '19%',
					bottom: 2,
					width: '62%',
					height: 20,
					borderRadius: '50%',
					background:
						'radial-gradient(ellipse, rgba(0,0,0,.58) 0%, rgba(0,0,0,.24) 52%, transparent 76%)',
				}}
			/>
			<Img
				alt=""
				src={asset('germany_present.png')}
				style={{...fullFrame, objectFit: 'contain'}}
			/>
		</div>
	);
};

export const SC22: React.FC = () => {
	const frame = useCurrentFrame();
	const hideText =
		getInputProps<{readonly sc22HideText: boolean}>().sc22HideText === true;

	const mapScale = interpolate(frame, [0, 145], [1, 1.045], {
		...clamp,
		easing: Easing.inOut(Easing.quad),
	});
	const russiaLocatorOpacity = interpolate(
		frame,
		[8, 32, 142, 149],
		[0, 0.34, 0.34, 0.2],
		clamp,
	);
	const revolutionMaskOpacity = frame < 480 ? 0.22 : 0;
	const treatyMaskOpacity = frame < 660 ? 0.2 : 0;
	const exitMaskOpacity = interpolate(frame, [660, 720], [0.2, 0], clamp);
	const westwardProgress = interpolate(frame, [830, 890], [0, 1], {
		...clamp,
		easing: Easing.out(Easing.cubic),
	});
	const yearOpacity = interpolate(
		frame,
		[8, 18, 135, 149],
		[0, 1, 1, 0],
		clamp,
	);
	const treatyOpacity = interpolate(
		frame,
		[492, 510, 642, 659],
		[0, 1, 1, 0],
		clamp,
	);
	const exitTitleOpacity = interpolate(
		frame,
		[672, 690, 798, 809],
		[0, 1, 1, 0],
		clamp,
	);
	const germanyTitleOpacity = interpolate(
		frame,
		[842, 860, DURATION - 1],
		[0, 1, 1],
		clamp,
	);
	const winterScale = interpolate(frame, [150, 299], [1.015, 1.055], clamp);

	return (
		<AbsoluteFill style={{backgroundColor: '#121a20', overflow: 'hidden'}}>
			{frame < 150 ? (
				<MapWorld
					russiaOpacity={russiaLocatorOpacity}
					cameraScale={mapScale}
					westwardProgress={0}
					showRussiaLabel={!hideText}
				/>
			) : null}

			{frame >= 150 && frame < 300 ? (
				<>
					<Img
						alt=""
						src={asset('bg_eastern_front_winter.png')}
						style={{...fullFrame, objectFit: 'cover', scale: winterScale}}
					/>
					<div
						style={{
							...fullFrame,
							background:
								'linear-gradient(180deg, rgba(8,15,22,.28), rgba(8,15,22,.04) 36%, rgba(8,15,22,.36))',
						}}
					/>
					<RussiaOfficer frame={frame} hideText={hideText} />
					<TitleCard
						title="THE ARMY IS EXHAUSTED"
						kicker={null}
						support={null}
						opacity={interpolate(
							frame,
							[188, 205, 280, 299],
							[0, 1, 1, 0],
							clamp,
						)}
						hideText={hideText}
					/>
				</>
			) : null}

			{frame >= 300 && frame < 480 ? (
				<>
					<MapWorld
						russiaOpacity={revolutionMaskOpacity}
						cameraScale={1.035}
						westwardProgress={0}
						showRussiaLabel={!hideText}
					/>
					<RevolutionInset frame={frame} hideText={hideText} />
				</>
			) : null}

			{frame >= 480 && frame < 660 ? (
				<MapWorld
					russiaOpacity={treatyMaskOpacity}
					cameraScale={1.035}
					westwardProgress={0}
					showRussiaLabel={!hideText}
				/>
			) : null}

			{frame >= 660 && frame < 810 ? (
				<MapWorld
					russiaOpacity={exitMaskOpacity}
					cameraScale={1.035}
					westwardProgress={0}
					showRussiaLabel={false}
				/>
			) : null}

			{frame >= 810 ? (
				<>
					<MapWorld
						russiaOpacity={0}
						cameraScale={1.035}
						westwardProgress={westwardProgress}
						showRussiaLabel={false}
					/>
					<GermanyOfficer frame={frame} />
				</>
			) : null}

			{frame < 150 ? (
				<TitleCard
					title="1917"
					kicker={null}
					support={null}
					opacity={yearOpacity}
					hideText={hideText}
				/>
			) : null}
			{frame >= 480 && frame < 660 ? (
				<TitleCard
					title="3 MARCH 1918"
					kicker="LATER"
					support="BREST-LITOVSK PEACE"
					opacity={treatyOpacity}
					hideText={hideText}
				/>
			) : null}
			{frame >= 660 && frame < 810 ? (
				<TitleCard
					title="RUSSIA LEAVES THE WAR"
					kicker={null}
					support={null}
					opacity={exitTitleOpacity}
					hideText={hideText}
				/>
			) : null}
			{frame >= 810 ? (
				<TitleCard
					title="GERMANY TURNS WEST"
					kicker={null}
					support={null}
					opacity={germanyTitleOpacity}
					hideText={hideText}
				/>
			) : null}
		</AbsoluteFill>
	);
};
