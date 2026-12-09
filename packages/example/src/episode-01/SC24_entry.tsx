/* eslint-disable @remotion/valid-composition-and-folder-name */
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {SC24} from './scenes/SC24';

const SC24Entry: React.FC = () => (
	<Composition
		id="WWI_EP1_SC24"
		component={SC24}
		durationInFrames={1122}
		fps={30}
		width={1920}
		height={1080}
	/>
);

registerRoot(SC24Entry);
