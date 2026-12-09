/* eslint-disable @remotion/valid-composition-and-folder-name */
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {SC26, SC26_DURATION_IN_FRAMES} from './scenes/SC26';

const SC26Entry: React.FC = () => (
	<Composition
		id="WWI_EP1_SC26"
		component={SC26}
		durationInFrames={SC26_DURATION_IN_FRAMES}
		fps={30}
		width={1920}
		height={1080}
	/>
);

registerRoot(SC26Entry);
