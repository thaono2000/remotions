/* eslint-disable @remotion/valid-composition-and-folder-name */
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {SC17} from './scenes/SC17';

const SC17Entry: React.FC = () => (
	<Composition
		id="WWI_EP1_SC17"
		component={SC17}
		durationInFrames={1110}
		fps={30}
		width={1920}
		height={1080}
	/>
);

registerRoot(SC17Entry);
