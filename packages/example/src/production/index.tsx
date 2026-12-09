/* eslint-disable @remotion/valid-composition-and-folder-name */
// Separate entry point for the reusable production system, so the WWI
// compositions (src/episode-01) and the shared Root.tsx stay untouched.
//
// From packages/example:
//   node_modules/.bin/remotion still src/production/index.tsx RIG_DEMO --public-dir "/Users/thao/Workspace/remotion"
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {RigDemo} from './RigDemo';

const ProductionRoot: React.FC = () => (
	<Composition id="RIG_DEMO" component={RigDemo} durationInFrames={180} fps={30} width={1920} height={1080} />
);

registerRoot(ProductionRoot);
