const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const sourcePath = path.join(
	root,
	'assets/references/europa_1914_reference.svg',
);
const outputDir = path.join(root, 'assets/sc02-country-masks-v13');

const source = fs.readFileSync(sourcePath, 'utf8');
const bodyStart = source.indexOf('<path ');
const waterStart = source.indexOf('<g id="Gewässer">');

if (bodyStart === -1 || waterStart === -1 || waterStart <= bodyStart) {
	throw new Error('Could not isolate the reference map geometry');
}

const mapGeometry = source.slice(bodyStart, waterStart);
const viewBox = '0 0 1363.199 1363.2';

const svg = (content) =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" preserveAspectRatio="xMidYMid meet">${content}</svg>`;

const baseMap = svg(`
<defs>
  <radialGradient id="map-bg" cx="50%" cy="44%" r="72%">
    <stop offset="0" stop-color="#203c4d"/>
    <stop offset="1" stop-color="#091722"/>
  </radialGradient>
</defs>
<rect width="1363.199" height="1363.2" fill="url(#map-bg)"/>
<style>
  path { fill: #425766 !important; stroke: #9caeb0 !important; stroke-width: 1.6 !important; stroke-linejoin: round !important; }
</style>
${mapGeometry}`);

const targets = {
	GBR: {file: 'britain.svg', selector: '#gb-gbn'},
	FRA: {file: 'france.svg', selector: '#fr'},
	DEU: {file: 'germany.svg', selector: '#Deutsches_Reich'},
	RUS: {file: 'russia.svg', selector: 'path[fill="#00CBA4"]'},
	AHU: {file: 'austria-hungary.svg', selector: '#at'},
};

fs.mkdirSync(outputDir, {recursive: true});
fs.writeFileSync(path.join(root, 'assets/bg_euro_map_v13.svg'), baseMap);

for (const {file, selector} of Object.values(targets)) {
	const mask = svg(`
<style>
  path { opacity: 0 !important; fill: #fff !important; stroke: none !important; }
  ${selector} { opacity: 1 !important; fill: #fff !important; stroke: none !important; }
</style>
${mapGeometry}`);
	fs.writeFileSync(path.join(outputDir, file), mask);
}

console.log(
	'Generated corrected SC02 V13 SVG map and five masks from the verified 1914 reference.',
);
