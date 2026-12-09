const fs = require('node:fs');
const path = require('node:path');
const sharp = require('../packages/example/node_modules/sharp');

const root = path.resolve(__dirname, '..');
const source = path.join(root, 'assets/bg_euro_map_new.png');
const output = path.join(root, 'assets/sc03-country-masks');
const countries = [
	{name: 'britain', seed: [440, 370], minimum: 10000},
	{name: 'france', seed: [430, 520], minimum: 20000},
	{name: 'germany', seed: [700, 480], minimum: 15000},
	{name: 'russia', seed: [1200, 280], minimum: 100000},
	{name: 'austria-hungary', seed: [760, 610], minimum: 7000},
	{name: 'italy', seed: [700, 650], minimum: 5000},
];

const main = async () => {
	const {data, info} = await sharp(source)
		.removeAlpha()
		.raw()
		.toBuffer({resolveWithObject: true});
	const {width, height} = info;
	const pixelCount = width * height;
	fs.mkdirSync(output, {recursive: true});

	for (const country of countries) {
		const [seedX, seedY] = country.seed;
		const seed = seedY * width + seedX;
		const seedOffset = seed * 3;
		const seedColor = [data[seedOffset], data[seedOffset + 1], data[seedOffset + 2]];
		const selected = new Uint8Array(pixelCount);
		const queue = new Int32Array(pixelCount);
		const toleranceSquared = 44 ** 2;
		let head = 0;
		let tail = 0;
		let count = 0;
		let minX = width;
		let minY = height;
		let maxX = 0;
		let maxY = 0;

		const canAdd = (pixel) => {
			if (selected[pixel]) return false;
			const offset = pixel * 3;
			const redDifference = data[offset] - seedColor[0];
			const greenDifference = data[offset + 1] - seedColor[1];
			const blueDifference = data[offset + 2] - seedColor[2];
			return (
				redDifference ** 2 + greenDifference ** 2 + blueDifference ** 2 <=
				toleranceSquared
			);
		};

		if (!canAdd(seed)) throw new Error(`Invalid ${country.name} seed`);
		selected[seed] = 1;
		queue[tail++] = seed;
		while (head < tail) {
			const pixel = queue[head++];
			const x = pixel % width;
			const y = Math.floor(pixel / width);
			count++;
			minX = Math.min(minX, x);
			minY = Math.min(minY, y);
			maxX = Math.max(maxX, x);
			maxY = Math.max(maxY, y);
			for (const neighbor of [
				x > 0 ? pixel - 1 : -1,
				x + 1 < width ? pixel + 1 : -1,
				y > 0 ? pixel - width : -1,
				y + 1 < height ? pixel + width : -1,
			]) {
				if (neighbor >= 0 && canAdd(neighbor)) {
					selected[neighbor] = 1;
					queue[tail++] = neighbor;
				}
			}
		}

		if (count < country.minimum) {
			throw new Error(`${country.name} mask unexpectedly small: ${count}`);
		}

		const rgba = Buffer.alloc(pixelCount * 4);
		for (let pixel = 0; pixel < pixelCount; pixel++) {
			const offset = pixel * 4;
			rgba[offset] = 255;
			rgba[offset + 1] = 255;
			rgba[offset + 2] = 255;
			rgba[offset + 3] = selected[pixel] ? 255 : 0;
		}

		await sharp(rgba, {raw: {width, height, channels: 4}})
			.png()
			.toFile(path.join(output, `${country.name}.png`));
		console.log(`${country.name}: ${count} pixels, bounds ${minX},${minY}–${maxX},${maxY}`);
	}
};

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
