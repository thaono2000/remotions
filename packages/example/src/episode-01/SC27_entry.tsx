/* eslint-disable @remotion/valid-composition-and-folder-name */
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {SC27} from './scenes/SC27';

const SC27Entry: React.FC = () => (
	<Composition
		id="WWI_EP1_SC27"
		component={SC27}
		durationInFrames={1600}
		fps={30}
		width={1920}
		height={1080}
	/>
);

registerRoot(SC27Entry);
