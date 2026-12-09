/* eslint-disable @remotion/valid-composition-and-folder-name */
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {SC23} from './scenes/SC23';

const SC23Entry: React.FC = () => (
	<Composition
		id="WWI_EP1_SC23"
		component={SC23}
		durationInFrames={1136}
		fps={30}
		width={1920}
		height={1080}
	/>
);

registerRoot(SC23Entry);
