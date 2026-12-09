import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {expressionAt, LayeredCharacter, talkFlap} from './LayeredCharacter';

// Test bench for the head/body rigs: expression changes, mouth flap and head tilt.
// Plain background on purpose, so any seam between head and body is visible.

const Slot: React.FC<{
	readonly left: number;
	readonly label: string;
	readonly expression: string | null;
	readonly children: React.ReactNode;
}> = ({left, label, expression, children}) => (
	<div style={{position: 'absolute', left, bottom: 60, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
		{children}
		<div style={{marginTop: 8, fontFamily: 'Arial, sans-serif', fontSize: 26, fontWeight: 700, color: '#f3ead8'}}>
			{label}: {expression ?? 'original head'}
		</div>
	</div>
);

export const RigDemo: React.FC = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();

	// Britain: listens, talks (frames 30–90), is startled at 100, recovers at 150.
	const gbTalking = frame >= 30 && frame < 90;
	const gbExpr = gbTalking
		? talkFlap(frame, 'gb', 'talking', 'stern')
		: expressionAt(frame, [
				{from: 0, expression: 'stern'},
				{from: 100, expression: 'startled'},
				{from: 150, expression: 'stern'},
			]);
	const gbJolt = spring({frame: frame - 100, fps, config: {damping: 9, stiffness: 180}});
	const gbTilt = (gbTalking ? 1.5 * Math.sin(frame / 5) : 0) + (frame >= 100 && frame < 150 ? -4 * (1 - gbJolt) : 0);

	// Germany: talks (40–100), then shouts (100–140), then back to stern.
	const deTalking = frame >= 40 && frame < 100;
	const deExpr = deTalking
		? talkFlap(frame, 'de', 'talking', 'stern')
		: expressionAt(frame, [
				{from: 0, expression: 'stern'},
				{from: 100, expression: 'shouting'},
				{from: 140, expression: 'stern'},
			]);
	const deTilt = deTalking ? 1.2 * Math.sin(frame / 4) : frame >= 100 && frame < 140 ? interpolate(frame, [100, 106], [0, 3], {extrapolateRight: 'clamp'}) : 0;

	// France: stern, surprised at 110.
	const frExpr = expressionAt(frame, [
		{from: 0, expression: 'stern'},
		{from: 110, expression: 'surprised'},
	]);

	return (
		<AbsoluteFill style={{background: 'linear-gradient(#41505c, #2a333b)'}}>
			<Slot left={120} label="britain-officer / explain" expression={gbExpr}>
				<LayeredCharacter rig="britain-officer" pose="explain" expression={gbExpr} height={860} headTilt={gbTilt} flip={false} />
			</Slot>
			<Slot left={720} label="germany-officer / talk" expression={deExpr}>
				<LayeredCharacter rig="germany-officer" pose="talk" expression={deExpr} height={820} headTilt={deTilt} flip={false} />
			</Slot>
			<Slot left={1320} label="france-officer / react" expression={frExpr}>
				<LayeredCharacter rig="france-officer" pose="react" expression={frExpr} height={860} headTilt={0} flip={false} />
			</Slot>
		</AbsoluteFill>
	);
};
