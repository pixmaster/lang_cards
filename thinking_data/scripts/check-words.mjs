// Checks the word files: format, empty words, genders, titles, groups, the mark of phrases, repeated words, and that
// topics.json lists every set. Takes a second.
//   node thinking_data/scripts/check-words.mjs [folder with sets ...]
// Without arguments it checks every pair in src/assets/words. A folder without topics.json is checked without it,
// so new sets can be checked before they are added.
/* eslint-disable no-console */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '../..');
const wordsRoot = path.join(root, 'src/assets/words');
const { genders, groups } = JSON.parse(readFileSync(path.join(root, 'src/assets/settings.json'), 'utf8'));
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

	if (!groups.includes(set.group)) {
		fail(file, `unknown group "${set.group ?? ''}", settings.json has ${groups.join(', ')}`);
	}

	if ('phrases' in set && set.phrases !== true) {
		fail(file, '"phrases" is true or left out');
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
			if (gender && !genders[lang]?.includes(gender)) {
				fail(file, `"${word}" has an unknown gender ${gender}`);
			}
			if (seen.has(word.toLowerCase())) {
				fail(file, `"${word}" is twice in the set: put the synonyms on one card or add which one is meant`);
			}
			seen.add(word.toLowerCase());
		});
	}
};

/** A word with its translation has one card in the whole pair. Case and punctuation do not make another card. */
const checkRepeats = (sets) => {
	const seen = new Map();

	for (const { file, langs, words } of sets) {
		for (const item of words) {
			const card = langs.map(lang => item[lang]?.word?.toLowerCase().replace(/[?!.…,]/g, '').trim()).join(' = ');

			if (seen.has(card)) {
				fail(file, `"${card}" is also in ${seen.get(card)}`);
			}
			seen.set(card, file);
		}
	}
};

/** A group has either words or phrases. If it has both, the mark was forgotten in some set. */
const checkPhrases = (folder, sets) => {
	for (const group of groups) {
		const [marked, plain] = [true, false].map(phrases => sets.filter(set => set.group === group && Boolean(set.phrases) === phrases));

		if (marked.length && plain.length) {
			fail(folder, `"${group}" has sets with "phrases" (${marked.length}) and without it: ${plain.map(({ file }) => file).join(', ')}`);
		}
	}
};

for (const folder of folders) {
	const files = readdirSync(folder).filter(name => name.endsWith('.json') && name !== 'topics.json');
	const topicsFile = path.join(folder, 'topics.json');
	const sets = [];

	for (const name of files) {
		const file = `${path.basename(folder)}/${name}`;

		try {
			const set = JSON.parse(readFileSync(path.join(folder, name), 'utf8'));

			checkSet(file, set);
			sets.push({ file, ...set });
		} catch (error) {
			fail(file, error.message);
		}
	}

	checkRepeats(sets.filter(set => set.langs && set.words));
	checkPhrases(path.basename(folder), sets);

	if (existsSync(topicsFile)) {
		const listedTopics = JSON.parse(readFileSync(topicsFile, 'utf8'));
		const listed = listedTopics.map(topic => topic.file);
		const isOld = ({ file, phrases }) => sets.some(set => path.basename(set.file) === file && Boolean(set.phrases) !== Boolean(phrases));

		files.filter(name => !listed.includes(name)).forEach(name => fail(path.basename(folder), `${name} is not in topics.json`));
		listed.filter(name => !files.includes(name)).forEach(name => fail(path.basename(folder), `topics.json lists ${name}, which does not exist`));
		listedTopics.filter(isOld).forEach(({ file }) => fail(path.basename(folder), `"phrases" of ${file} is old in topics.json, run topics:generate`));
	}
	console.log(`     ${path.basename(folder)}: ${files.length} sets, ${sets.reduce((sum, set) => sum + (set.words?.length ?? 0), 0)} words`);
}

console.log(failed ? `${failed} failed` : 'ok');
process.exitCode = failed ? 1 : 0;
