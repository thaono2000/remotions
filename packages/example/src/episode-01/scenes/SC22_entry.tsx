/* eslint-disable @remotion/valid-composition-and-folder-name */
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {SC22} from './SC22';

const SC22Entry: React.FC = () => (
	<Composition
		id="WWI_EP1_SC22"
		component={SC22}
		durationInFrames={1020}
		fps={30}
		width={1920}
		height={1080}
	/>
);

registerRoot(SC22Entry);
