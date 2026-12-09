/* eslint-disable @remotion/valid-composition-and-folder-name */
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {SC19} from './SC19';

const SC19Root: React.FC = () => (
	<Composition
		id="WWI_EP1_SC19"
		component={SC19}
		durationInFrames={1080}
		fps={30}
		width={1920}
		height={1080}
	/>
);

registerRoot(SC19Root);
