import path from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';
import fastGlob from 'fast-glob';

const langs = ['ru-sk'];
const globPattern = `./src/assets/words/${langs[0]}/*.json`;
const paths = await fastGlob(globPattern, { absolute: true, onlyFiles: true, ignore:['**/topics.json'] });

paths.forEach((wordsPath) => {
	const words = JSON.parse(readFileSync(wordsPath, 'utf8')).words;
	const vocabulary = {};

	words.forEach((wordItem) => {
		Object.keys(wordItem).forEach((lang) => {
			if (!vocabulary[lang]) {
				vocabulary[lang] = [];
			}
			vocabulary[lang].push(wordItem[lang].word);
		});
	});

	let text = '';

	Object.keys(vocabulary).forEach((lang) => {
		text += `${vocabulary[lang].join(';')}\n`;
	});

	writeFileSync(`./src/assets/words/${langs[0]}/csv/${path.basename(wordsPath, '.json')}.csv`, text);
});
