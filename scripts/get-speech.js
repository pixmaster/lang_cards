// Downloads what the recognition of Slovak speech needs into speech/, about 33 MB: tinyasr, compiled to WebAssembly, and its
// models. The folder is not in git. Files that are already there and correct are kept.
//   npm run speech:get
/* eslint-disable no-console */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

// A commit, not a branch: the program and the models have to fit each other.
const SOURCE = 'https://raw.githubusercontent.com/dkaraush/tinyasr/c2e03f26442ab2e4b9e14c3919a85eede2f86d84';
const files = {
	'web/tinyasr.wasm': 'feaf674f85b66ff80243397f3c10f103d5eef92ffae277490601ea45af2eb0e7',
	'models/silero_vad.onnx.gz': '4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13',
	'models/pl-cs-sk.tzf.gz': '571550b959e5214de3d8426db75cf108eda63bb532795200c32f0838fbb91849'
};
const folder = path.join(import.meta.dirname, '../speech');
const isCorrect = (bytes, hash) => createHash('sha256').update(bytes).digest('hex') === hash;

mkdirSync(folder, { recursive: true });

await Promise.all(Object.entries(files).map(async ([file, hash]) => {
	const target = path.join(folder, path.basename(file));

	if (existsSync(target) && isCorrect(readFileSync(target), hash)) {
		return console.log(`${path.basename(file)}: already there`);
	}

	const response = await fetch(`${SOURCE}/${file}`);

	if (!response.ok) {
		throw new Error(`${response.status} ${response.url}`);
	}

	const bytes = Buffer.from(await response.arrayBuffer());

	if (!isCorrect(bytes, hash)) {
		throw new Error(`${file}: the checksum is wrong`);
	}
	writeFileSync(target, bytes);
	console.log(`${path.basename(file)}: ${(bytes.length / 1e6).toFixed(1)} MB`);
}));
