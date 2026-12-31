/* eslint-disable no-console */
import path from 'node:path';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import fastGlob from 'fast-glob';

import { matchGenders } from './lib/genders.js';
import { serializeSet } from './lib/sets.js';

const langs = ['ru-sk'];
const globPattern = `./src/assets/words/${langs[0]}/csv/*.csv`;
const paths = await fastGlob(globPattern, { absolute: true, onlyFiles: true });

paths.forEach((csvPath) => {
	const lines = readFileSync(csvPath, 'utf8').split('\n').filter(line => line.length > 0);
	const rows = lines.map(line => line.split(';'));

	const jsonPath = `./src/assets/words/${langs[0]}/${path.basename(csvPath, '.csv')}.json`;
	const existing = existsSync(jsonPath) ? JSON.parse(readFileSync(jsonPath, 'utf8')) : null;
	const langCodes = existing?.langs ?? langs[0].split('-');

	const columns = langCodes.map((lang, langIndex) => {
		const list = rows[langIndex].map(word => word.trim());
		const matches = matchGenders((existing?.words ?? []).map(item => item[lang]), list);

		return list.map((word, index) => {
			const { gender, replaced } = matches[index];

			if (replaced) {
				console.log(`${path.basename(jsonPath)}: "${replaced}" is now "${word}", check its gender: ${gender}`);
			}

			return { word, gender };
		});
	});
	const words = columns[0].map((_, index) => Object.fromEntries(langCodes.map((lang, langIndex) => [lang, columns[langIndex][index]])));

	const data = {
		langs: langCodes,
		title: existing?.title ?? {},
		group: existing?.group,
		phrases: existing?.phrases,
		words
	};

	writeFileSync(jsonPath, serializeSet(data));
});
