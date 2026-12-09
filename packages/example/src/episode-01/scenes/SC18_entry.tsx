/* eslint-disable @remotion/valid-composition-and-folder-name */
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {SC18} from './SC18';

const SC18Root: React.FC = () => (
	<Composition
		id="WWI_EP1_SC18"
		component={SC18}
		durationInFrames={1170}
		fps={30}
		width={1920}
		height={1080}
	/>
);

registerRoot(SC18Root);
