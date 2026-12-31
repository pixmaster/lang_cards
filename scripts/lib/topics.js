// The list of sets of one pair. Used by generate-topics.js and by the server of the word editor.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

/** Names of the files with words in the folder of a pair. */
export const listSets = async (dir) => {
	const entries = await readdir(dir, { withFileTypes: true });

	return entries
		.filter(entry => entry.isFile() && entry.name.endsWith('.json') && entry.name !== 'topics.json')
		.map(entry => entry.name)
		.sort((a, b) => a.localeCompare(b));
};

/** Writes topics.json from what the sets say about themselves. A set without a title is called by the name of its file. */
export const generateTopics = async (dir) => {
	const topics = [];

	for (const file of await listSets(dir)) {
		const { langs, title, group, phrases } = JSON.parse(await readFile(path.join(dir, file), 'utf8'));
		const names = langs.map(lang => [lang, title?.[lang]?.trim() || path.basename(file, '.json')]);

		topics.push({ title: Object.fromEntries(names), group, phrases, file });
	}

	await writeFile(path.join(dir, 'topics.json'), `${JSON.stringify(topics, null, 2)}\n`);

	return topics;
};
