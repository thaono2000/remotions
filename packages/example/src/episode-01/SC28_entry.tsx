/* eslint-disable @remotion/valid-composition-and-folder-name */
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {SC28} from './scenes/SC28';

const SC28Entry: React.FC = () => (
	<Composition
		id="WWI_EP1_SC28"
		component={SC28}
		durationInFrames={1050}
		fps={30}
		width={1920}
		height={1080}
	/>
);

registerRoot(SC28Entry);
