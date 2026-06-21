import path from 'node:path';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import fastGlob from 'fast-glob';

const langs = ['ru-sk'];
const globPattern = `./src/assets/words/${langs[0]}/csv/*.csv`;
const paths = await fastGlob(globPattern, { absolute: true, onlyFiles: true });

const serialize = (data) => {
	const langCodes = data.langs;
	const titleStr = `{${langCodes.map(lang => `${JSON.stringify(lang)}: ${JSON.stringify(data.title[lang] ?? '')}`).join(', ')}}`;
	const wordLines = data.words.map((wordItem) => {
		const parts = langCodes.map(lang => `${JSON.stringify(lang)}: {"word": ${JSON.stringify(wordItem[lang].word)}, "gender": ${JSON.stringify(wordItem[lang].gender)}}`);

		return `    {${parts.join(', ')}}`;
	});

	return [
		'{',
		`  "type": ${JSON.stringify(data.type)},`,
		`  "langs":${JSON.stringify(langCodes).replace(/,/g, ', ')},`,
		`  "title": ${titleStr},`,
		'  "words": [',
		wordLines.join(',\n'),
		'  ]',
		'}',
		''
	].join('\n');
};

paths.forEach((csvPath) => {
	const lines = readFileSync(csvPath, 'utf8').split('\n').filter(line => line.length > 0);
	const rows = lines.map(line => line.split(';'));

	const jsonPath = `./src/assets/words/${langs[0]}/${path.basename(csvPath, '.csv')}.json`;
	const existing = existsSync(jsonPath) ? JSON.parse(readFileSync(jsonPath, 'utf8')) : null;
	const langCodes = existing?.langs ?? langs[0].split('-');

	const words = rows[0].map((_, wordIndex) =>
		langCodes.reduce((wordItem, lang, langIndex) => {
			wordItem[lang] = {
				word: rows[langIndex][wordIndex].trim(),
				gender: existing?.words?.[wordIndex]?.[lang]?.gender ?? null
			};

			return wordItem;
		}, {})
	);

	const data = {
		type: existing?.type ?? 'single',
		langs: langCodes,
		title: existing?.title ?? {},
		words
	};

	writeFileSync(jsonPath, serialize(data));
});
