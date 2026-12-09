/* eslint-disable @remotion/valid-composition-and-folder-name */
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {SC21} from './SC21';

const SC21Root: React.FC = () => (
	<Composition
		id="WWI_EP1_SC21"
		component={SC21}
		durationInFrames={1140}
		fps={30}
		width={1920}
		height={1080}
	/>
);

registerRoot(SC21Root);
