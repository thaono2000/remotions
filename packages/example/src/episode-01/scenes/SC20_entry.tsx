/* eslint-disable @remotion/valid-composition-and-folder-name */
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {SC20} from './SC20';

const SC20Root: React.FC = () => (
	<Composition
		id="WWI_EP1_SC20"
		component={SC20}
		durationInFrames={1020}
		fps={30}
		width={1920}
		height={1080}
	/>
);

registerRoot(SC20Root);
