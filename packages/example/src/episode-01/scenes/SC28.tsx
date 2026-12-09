import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';

const DURATION = 1050;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const asset = (name: string) => staticFile(`assets/${name}`);

export const SC28: React.FC = () => {
	const frame = useCurrentFrame();
	const memorialOpacity = interpolate(frame, [792, 810], [1, 0], clamp);
	const endcardOpacity = interpolate(frame, [792, 810], [0, 1], clamp);
	const openingFade = interpolate(frame, [0, 18], [1, 0], clamp);
	const womanX = interpolate(frame, [0, 42], [-28, 0], clamp);
	const consequenceTitle = interpolate(frame, [36, 54, 294, 312], [0, 1, 1, 0], clamp);
	const griefLine = interpolate(frame, [150, 168, 294, 312], [0, 1, 1, 0], clamp);
	const warTitle = interpolate(frame, [330, 348, 552, 570], [0, 1, 1, 0], clamp);
		const neverAgain = interpolate(frame, [552, 570, 774, 792], [0, 1, 1, 0], clamp);
	const partTwo = interpolate(frame, [825, 843, DURATION - 1], [0, 1, 1], clamp);
	const memorialCameraOptions = {...clamp, easing: Easing.inOut(Easing.quad)};
	const memorialScale = interpolate(frame, [330, 390, 480, 570], [1, 1.04, 1.1, 1.15], memorialCameraOptions);
	const memorialX = interpolate(frame, [330, 390, 480, 570], [0, 32, 70, 96], memorialCameraOptions);
	const memorialY = interpolate(frame, [330, 390, 480, 570], [0, -12, -60, -106], memorialCameraOptions);

	return (
		<AbsoluteFill style={{backgroundColor: '#111417', overflow: 'hidden'}}>
			{frame < 330 ? (
				<AbsoluteFill>
					<Img
						alt="A quiet military cemetery at sunset"
						src={asset('bg_cemetery_sunset.png')}
						style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}}
					/>
					<div
						style={{
							position: 'absolute',
							inset: 0,
							background: 'linear-gradient(90deg, rgba(12,17,22,.12), rgba(12,17,22,.48) 48%, rgba(12,17,22,.72)), linear-gradient(0deg, rgba(8,12,16,.36), transparent 48%)',
						}}
					/>
					<div
						style={{
							position: 'absolute',
							left: 84 + womanX,
							bottom: 27,
							width: 500,
							height: 34,
							borderRadius: '50%',
							background: 'radial-gradient(ellipse, rgba(0,0,0,.55), transparent 72%)',
						}}
					/>
					<Img
						alt="A grieving woman holding a letter"
						src={asset('grieving_wwi_woman_with_letter.png')}
						style={{
							position: 'absolute',
							left: 64 + womanX,
							bottom: 38,
							height: 790,
							width: 593,
							objectFit: 'contain',
							objectPosition: 'bottom center',
						}}
					/>
					<div
						style={{
							position: 'absolute',
							left: 755,
							top: 318,
							width: 1065,
							padding: '24px 34px 30px',
							borderLeft: '6px solid #d6b884',
							backgroundColor: 'rgba(14,19,23,.64)',
							color: '#f5eddd',
							fontFamily: 'Georgia, serif',
							textShadow: '0 3px 14px rgba(0,0,0,.62)',
							opacity: consequenceTitle,
						}}
					>
						<div style={{fontSize: 74, fontWeight: 700, lineHeight: 1.08}}>THE WAR ENDED.</div>
						<div style={{marginTop: 16, color: '#e5d2ae', fontSize: 43, lineHeight: 1.2, opacity: griefLine}}>The grief did not.</div>
					</div>
				</AbsoluteFill>
			) : null}

			{frame >= 330 && frame < 810 ? (
				<AbsoluteFill style={{opacity: memorialOpacity}}>
					{frame < 570 ? (
						<>
							<Img
								alt="A mourning soldier among graves and poppies"
								src={asset('scene_p7_06_never_again_outro.png')}
								style={{
									position: 'absolute',
									inset: 0,
									width: '100%',
									height: '100%',
									objectFit: 'cover',
									scale: memorialScale,
									translate: `${memorialX}px ${memorialY}px`,
									transformOrigin: '38% 54%',
								}}
							/>
							<div
								style={{
									position: 'absolute',
									inset: 0,
									background: 'linear-gradient(180deg, rgba(9,13,18,.56), transparent 42%), linear-gradient(0deg, rgba(9,13,18,.16), transparent 45%)',
								}}
							/>
							<div
								style={{
									position: 'absolute',
									left: 170,
									top: 80,
									width: 1580,
									padding: '22px 32px 27px',
									backgroundColor: 'rgba(13,18,23,.64)',
									color: '#f8f0df',
									fontFamily: 'Georgia, serif',
									fontSize: 72,
									fontWeight: 700,
									letterSpacing: 0.2,
									textAlign: 'center',
									textShadow: '0 3px 12px rgba(0,0,0,.56)',
									opacity: warTitle,
								}}
							>
								THE WAR TO END ALL WARS?
							</div>
						</>
					) : (
						<>
							<Img
								alt="An empty cemetery at sunset"
								src={asset('bg_cemetery_sunset.png')}
								style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}}
							/>
							<div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(9,13,18,.42), transparent 52%), linear-gradient(0deg, rgba(9,13,18,.32), transparent 52%)'}} />
							<div
								style={{
									position: 'absolute',
									left: 170,
									top: 80,
									width: 1580,
									padding: '22px 32px 27px',
									backgroundColor: 'rgba(13,18,23,.64)',
									color: '#f8f0df',
									fontFamily: 'Georgia, serif',
									fontSize: 76,
									fontWeight: 700,
									letterSpacing: 1.2,
									textAlign: 'center',
									textShadow: '0 3px 12px rgba(0,0,0,.56)',
									opacity: neverAgain,
								}}
							>
								NEVER AGAIN?
								<div style={{marginTop: 14, color: '#e5d2ae', fontFamily: 'Arial, sans-serif', fontSize: 31, fontWeight: 500, letterSpacing: 0.5}}>
									A promise history would test.
								</div>
							</div>
						</>
					)}
				</AbsoluteFill>
			) : null}

			{frame >= 792 ? (
				<AbsoluteFill style={{opacity: endcardOpacity}}>
					<Img
						alt="A quiet battlefield at sunset for the end screen"
						src={asset('bg_outro_endscreen.png')}
						style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}}
					/>
					<div style={{position: 'absolute', inset: 0, backgroundColor: 'rgba(8,13,18,.48)'}} />
					<div
						style={{
							position: 'absolute',
							left: 118,
							top: 230,
							width: 900,
							color: '#f5eddd',
							fontFamily: 'Georgia, serif',
							textShadow: '0 3px 13px rgba(0,0,0,.65)',
							opacity: partTwo,
						}}
					>
						<div style={{color: '#e5d2ae', fontFamily: 'Arial, sans-serif', fontSize: 27, fontWeight: 800, letterSpacing: 4}}>WORLD WAR I · PART ONE</div>
						<div style={{marginTop: 24, fontSize: 59, fontWeight: 700, lineHeight: 1.12}}>THE STORY<br />CONTINUES.</div>
						<div style={{marginTop: 21, color: '#e5d2ae', fontFamily: 'Arial, sans-serif', fontSize: 33, fontWeight: 700, letterSpacing: 1.6}}>PART TWO — COMING NEXT</div>
					</div>
					<div
						style={{
							position: 'absolute',
							left: 1135,
							top: 245,
							width: 630,
							height: 354,
							border: '3px solid rgba(245,237,221,.88)',
							backgroundColor: 'rgba(8,13,18,.2)',
						}}
					/>
					<div
						style={{
							position: 'absolute',
							left: 1135,
							top: 619,
							width: 630,
							color: '#f5eddd',
							fontFamily: 'Arial, sans-serif',
							fontSize: 24,
							fontWeight: 800,
							letterSpacing: 3,
							textAlign: 'center',
							opacity: partTwo,
						}}
					>
						WATCH NEXT
					</div>
					<div
						style={{
							position: 'absolute',
							left: 118,
							bottom: 90,
							color: '#f5eddd',
							fontFamily: 'Arial, sans-serif',
							fontSize: 25,
							fontWeight: 700,
							letterSpacing: 2.5,
							textShadow: '0 3px 13px rgba(0,0,0,.65)',
							opacity: partTwo,
						}}
					>
						LIKE · SUBSCRIBE
					</div>
				</AbsoluteFill>
			) : null}

			<div style={{position: 'absolute', inset: 0, backgroundColor: '#090d11', opacity: openingFade, pointerEvents: 'none'}} />
		</AbsoluteFill>
	);
};
