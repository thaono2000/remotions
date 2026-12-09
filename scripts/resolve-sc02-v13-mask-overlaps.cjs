const fs = require('node:fs');
const path = require('node:path');
const {PNG} = require(
	path.join(__dirname, '../node_modules/.bun/pngjs@7.0.0/node_modules/pngjs'),
);

const root = path.resolve(__dirname, '..');
const dirs = [
	path.join(root, 'assets/sc02-country-masks-v13'),
	path.join(root, 'packages/example/public/assets/sc02-country-masks-v13'),
];
const files = [
	['GBR', 'britain.png'],
	['FRA', 'france.png'],
	['DEU', 'germany.png'],
	['RUS', 'russia.png'],
	['AHU', 'austria-hungary.png'],
];

for (const dir of dirs) {
	const images = files.map(([, file]) =>
		PNG.sync.read(fs.readFileSync(path.join(dir, file))),
	);
	const priority = {GBR: 5, FRA: 5, DEU: 4, RUS: 1, AHU: 3};
	let cleared = 0;

	for (let i = 0; i < images[0].width * images[0].height; i++) {
		const active = files
			.map(([id], index) => ({id, index}))
			.filter(({index}) => images[index].data[i * 4 + 3] > 128);
		if (active.length < 2) continue;

		const winner = active.reduce((best, item) =>
			priority[item.id] > priority[best.id] ? item : best,
		);
		for (const item of active) {
			if (item !== winner) {
				images[item.index].data[i * 4 + 3] = 0;
				cleared++;
			}
		}
	}

	for (const [, file] of files) {
		const index = files.findIndex(([, item]) => item === file);
		fs.writeFileSync(path.join(dir, file), PNG.sync.write(images[index]));
	}
	console.log(`${dir}: cleared ${cleared} shared boundary pixels`);
}
