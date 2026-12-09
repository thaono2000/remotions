const fs = require('node:fs');
const path = require('node:path');
const sharp = require('../packages/example/node_modules/sharp');

const root = path.resolve(__dirname, '..');
const source = path.join(root, 'assets/bg_europe_1914.png');
const output = path.join(root, 'assets/sc02-country-masks');
const countries = [
	{
		name: 'britain',
		seeds: [
			[580, 200],
			[480, 260],
		],
		minimum: 10000,
	},
	{name: 'france', seeds: [[700, 450]], minimum: 20000},
	{name: 'germany', seeds: [[900, 300]], minimum: 15000},
	{name: 'russia', seeds: [[1300, 150]], minimum: 100000},
	{name: 'austria-hungary', seeds: [[1100, 450]], minimum: 7000},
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
		const selected = new Uint8Array(pixelCount);
		let count = 0;
		let minX = width;
		let minY = height;
		let maxX = 0;
		let maxY = 0;

		for (const [seedX, seedY] of country.seeds) {
			const seed = seedY * width + seedX;
			const seedOffset = seed * 3;
			const red = data[seedOffset];
			const green = data[seedOffset + 1];
			const blue = data[seedOffset + 2];
			const toleranceSquared = 50 ** 2;
			const queue = new Int32Array(pixelCount);
			let head = 0;
			let tail = 0;
			const canAdd = (pixel) => {
				if (selected[pixel]) {
					return false;
				}

				const offset = pixel * 3;
				const redDifference = data[offset] - red;
				const greenDifference = data[offset + 1] - green;
				const blueDifference = data[offset + 2] - blue;
				return (
					redDifference ** 2 + greenDifference ** 2 + blueDifference ** 2 <=
					toleranceSquared
				);
			};

			if (!canAdd(seed)) {
				throw new Error(`Invalid ${country.name} seed at ${seedX},${seedY}`);
			}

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
		}

		if (count < country.minimum) {
			throw new Error(
				`${country.name} mask is unexpectedly small: ${count} pixels`,
			);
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
		console.log(
			`${country.name}: ${count} pixels, bounds ${minX},${minY}–${maxX},${maxY}`,
		);
	}
};

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
