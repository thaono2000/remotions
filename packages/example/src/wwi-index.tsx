/* eslint-disable @remotion/valid-composition-and-folder-name */
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {WWIYoutube30s} from './WWI/WWIYoutube30s';

const WWIRoot: React.FC = () => (
	<Composition
		id="WWI_YOUTUBE_30S"
		component={WWIYoutube30s}
		durationInFrames={900}
		fps={30}
		width={1920}
		height={1080}
	/>
);

registerRoot(WWIRoot);
