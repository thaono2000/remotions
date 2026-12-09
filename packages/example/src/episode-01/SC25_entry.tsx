/* eslint-disable @remotion/valid-composition-and-folder-name */
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {SC25} from './scenes/SC25';

const SC25Entry: React.FC = () => (
	<Composition
		id="WWI_EP1_SC25"
		component={SC25}
		durationInFrames={1080}
		fps={30}
		width={1920}
		height={1080}
	/>
);

registerRoot(SC25Entry);
