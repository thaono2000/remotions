/* eslint-disable @remotion/valid-composition-and-folder-name */
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {SC01} from './scenes/SC01';
import {SC02} from './scenes/SC02';
import {SC03} from './scenes/SC03';
import {SC04} from './scenes/SC04';
import {SC05} from './scenes/SC05';
import {SC06} from './scenes/SC06';
import {SC07} from './scenes/SC07';
import {SC08} from './scenes/SC08';
import {SC09} from './scenes/SC09';
import {SC10} from './scenes/SC10';
import {SC11} from './scenes/SC11';
import {SC12} from './scenes/SC12';
import {SC13} from './scenes/SC13';
import {SC14} from './scenes/SC14';
import {SC15} from './scenes/SC15';
import {SC16} from './scenes/SC16';

const Episode01Root: React.FC = () => (
	<>
		<Composition
			id="WWI_EP1_SC01"
			component={SC01}
			durationInFrames={1050}
			fps={30}
			width={1920}
			height={1080}
		/>
		<Composition
			id="WWI_EP1_SC02"
			component={SC02}
			durationInFrames={1758}
			fps={30}
			width={1920}
			height={1080}
		/>
		<Composition
			id="WWI_EP1_SC03"
			component={SC03}
			durationInFrames={1080}
			fps={30}
			width={1920}
			height={1080}
		/>
		<Composition
			id="WWI_EP1_SC04"
			component={SC04}
			durationInFrames={1305}
			fps={30}
			width={1920}
			height={1080}
		/>
		<Composition
			id="WWI_EP1_SC05"
			component={SC05}
			durationInFrames={780}
			fps={30}
			width={1920}
			height={1080}
		/>
		<Composition
			id="WWI_EP1_SC06"
			component={SC06}
			durationInFrames={910}
			fps={30}
			width={1920}
			height={1080}
		/>
		<Composition
			id="WWI_EP1_SC07"
			component={SC07}
			durationInFrames={990}
			fps={30}
			width={1920}
			height={1080}
		/>
		<Composition
			id="WWI_EP1_SC08"
			component={SC08}
			durationInFrames={1050}
			fps={30}
			width={1920}
			height={1080}
		/>
		<Composition
			id="WWI_EP1_SC09"
			component={SC09}
			durationInFrames={1110}
			fps={30}
			width={1920}
			height={1080}
		/>
		<Composition
			id="WWI_EP1_SC10"
			component={SC10}
			durationInFrames={1140}
			fps={30}
			width={1920}
			height={1080}
		/>
		<Composition
			id="WWI_EP1_SC11"
			component={SC11}
			durationInFrames={1080}
			fps={30}
			width={1920}
			height={1080}
		/>
		<Composition
			id="WWI_EP1_SC12"
			component={SC12}
			durationInFrames={1110}
			fps={30}
			width={1920}
			height={1080}
		/>
		<Composition
			id="WWI_EP1_SC13"
			component={SC13}
			durationInFrames={1050}
			fps={30}
			width={1920}
			height={1080}
		/>
		<Composition
			id="WWI_EP1_SC14"
			component={SC14}
			durationInFrames={1200}
			fps={30}
			width={1920}
			height={1080}
		/>
		<Composition
			id="WWI_EP1_SC15"
			component={SC15}
			durationInFrames={1170}
			fps={30}
			width={1920}
			height={1080}
		/>
		<Composition
			id="WWI_EP1_SC16"
			component={SC16}
			durationInFrames={1140}
			fps={30}
			width={1920}
			height={1080}
		/>
	</>
);

registerRoot(Episode01Root);
