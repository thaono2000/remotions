const fs = require('node:fs');
const path = require('node:path');
const {PNG} = require(
	path.join(__dirname, '../node_modules/.bun/pngjs@7.0.0/node_modules/pngjs'),
);

const root = path.resolve(__dirname, '..');
const maskDir = path.join(root, 'assets/sc02-country-masks');
const masks = {
	GBR: 'britain.png',
	FRA: 'france.png',
	DEU: 'germany.png',
	RUS: 'russia.png',
	AHU: 'austria-hungary.png',
};
const anchors = {
	GBR: [358, 551],
	FRA: [404, 721],
	DEU: [582, 631],
	RUS: [1368, 318],
	AHU: [756, 723],
};

const read = (file) => PNG.sync.read(fs.readFileSync(file));
const loaded = Object.fromEntries(
	Object.entries(masks).map(([id, file]) => [
		id,
		read(path.join(maskDir, file)),
	]),
);

const [first] = Object.values(loaded);
if (!first || first.width !== 1672 || first.height !== 941) {
	throw new Error('Verified SC02 map assets must be 1672x941');
}

for (const [id, image] of Object.entries(loaded)) {
	if (image.width !== first.width || image.height !== first.height) {
		throw new Error(`${id} mask dimensions do not match`);
	}
	const [x, y] = anchors[id];
	const px = Math.round((x / 1920) * image.width);
	const py = Math.round((y / 1080) * image.height);
	let covered = false;
	for (let dy = -5; dy <= 5 && !covered; dy++) {
		for (let dx = -5; dx <= 5; dx++) {
			const sampleX = Math.max(0, Math.min(image.width - 1, px + dx));
			const sampleY = Math.max(0, Math.min(image.height - 1, py + dy));
			if (image.data[(sampleY * image.width + sampleX) * 4 + 3] > 128) {
				covered = true;
				break;
			}
		}
	}
	if (!covered) {
		throw new Error(`${id} label anchor is outside its mask`);
	}
}

let overlapPixels = 0;
for (let i = 0; i < first.width * first.height; i++) {
	let active = 0;
	for (const image of Object.values(loaded)) {
		if (image.data[i * 4 + 3] > 128) active++;
	}
	if (active > 1) overlapPixels++;
}

if (overlapPixels !== 0) {
	throw new Error(`Country masks overlap on ${overlapPixels} pixels`);
}

const source = fs.readFileSync(
	path.join(root, 'packages/example/src/episode-01/scenes/SC02.tsx'),
	'utf8',
);
if ((source.match(/country\.id === 'AHU'/g) ?? []).length !== 1) {
	throw new Error('Austria-Hungary must have one authoritative label renderer');
}

if (
	source.includes('bg_europe_1914.png') ||
	source.includes('sc02-country-masks-v13')
) {
	throw new Error('SC02 still references an old map asset path');
}

console.log(
	'SC02 verified map asset validation passed: dimensions, anchors, overlap, and source references.',
);
