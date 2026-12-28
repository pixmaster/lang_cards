// Checks the word files: format, empty words, genders, titles, and that topics.json lists every set. Takes a second.
//   node thinking_data/scripts/check-words.mjs [folder with sets ...]
// Without arguments it checks every pair in src/assets/words. A folder without topics.json is checked without it,
// so new sets can be checked before they are added. A repeated word is only a note: it can be right.
/* eslint-disable no-console */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '../..');
const wordsRoot = path.join(root, 'src/assets/words');
const { genders } = JSON.parse(readFileSync(path.join(root, 'src/assets/settings.json'), 'utf8'));
const folders = process.argv.length > 2 ?
	process.argv.slice(2) :
	readdirSync(wordsRoot).map(pair => path.join(wordsRoot, pair));
let failed = 0;

const fail = (file, text) => {
	failed++;
	console.log(`FAIL ${file}: ${text}`);
};

const checkSet = (file, set) => {
	if (!Array.isArray(set.langs) || set.langs.length !== 2 || !Array.isArray(set.words) || !set.words.length) {
		return fail(file, 'needs two languages in "langs" and a list of "words"');
	}

	for (const lang of set.langs) {
		const seen = new Set();

		if (!set.title?.[lang]?.trim()) {
			fail(file, `no title in ${lang}`);
		}

		set.words.forEach((item, index) => {
			const { word, gender } = item[lang] ?? {};

			if (typeof word !== 'string' || !word.trim()) {
				return fail(file, `word ${index + 1} is empty in ${lang}`);
			}
			if (gender && !genders[lang]?.[gender]) {
				fail(file, `"${word}" has an unknown gender ${gender}`);
			}
			if (seen.has(word.toLowerCase())) {
				console.log(`note ${file}: "${word}" is repeated`);
			}
			seen.add(word.toLowerCase());
		});
	}
};

for (const folder of folders) {
	const files = readdirSync(folder).filter(name => name.endsWith('.json') && name !== 'topics.json');
	const topicsFile = path.join(folder, 'topics.json');
	let count = 0;

	for (const name of files) {
		const file = `${path.basename(folder)}/${name}`;

		try {
			const set = JSON.parse(readFileSync(path.join(folder, name), 'utf8'));

			checkSet(file, set);
			count += set.words?.length ?? 0;
		} catch (error) {
			fail(file, error.message);
		}
	}

	if (existsSync(topicsFile)) {
		const listed = JSON.parse(readFileSync(topicsFile, 'utf8')).map(topic => topic.file);

		files.filter(name => !listed.includes(name)).forEach(name => fail(path.basename(folder), `${name} is not in topics.json`));
		listed.filter(name => !files.includes(name)).forEach(name => fail(path.basename(folder), `topics.json lists ${name}, which does not exist`));
	}
	console.log(`     ${path.basename(folder)}: ${files.length} sets, ${count} words`);
}

console.log(failed ? `${failed} failed` : 'ok');
process.exitCode = failed ? 1 : 0;
