import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

import { serializeSet } from './sets.js';

const set = {
	langs: ['ru', 'sk'],
	title: { ru: 'Животные', sk: 'Zvieratá' },
	group: 'words-a1',
	words: [{ ru: { word: 'собака', gender: 'F' }, sk: { word: 'pes', gender: 'M' } }]
};

test('a word takes one line', () => {
	assert.equal(serializeSet(set), `{
  "langs":["ru", "sk"],
  "title": {"ru": "Животные", "sk": "Zvieratá"},
  "group": "words-a1",
  "words": [
    {"ru": {"word": "собака", "gender": "F"}, "sk": {"word": "pes", "gender": "M"}}
  ]
}
`);
});

test('only a set of phrases says that it has phrases', () => {
	assert.equal(JSON.parse(serializeSet({ ...set, phrases: true })).phrases, true);
	assert.ok(!('phrases' in JSON.parse(serializeSet({ ...set, phrases: false }))));
});

test('an empty or missing gender becomes null', () => {
	const words = [{ ru: { word: 'бежать', gender: '' }, sk: { word: 'bežať' } }];

	assert.deepEqual(JSON.parse(serializeSet({ ...set, words })).words, [{ ru: { word: 'бежать', gender: null }, sk: { word: 'bežať', gender: null } }]);
});

test('quotes and other special characters are kept', () => {
	const words = [{ ru: { word: 'он сказал "да"\\', gender: null }, sk: { word: 'povedal „áno“', gender: null } }];

	assert.deepEqual(JSON.parse(serializeSet({ ...set, words })).words, words);
});

test('a new set without words, titles and a group is valid', () => {
	assert.deepEqual(JSON.parse(serializeSet({ langs: ['ru', 'sk'], words: [] })), { langs: ['ru', 'sk'], title: { ru: '', sk: '' }, group: '', words: [] });
});

test('writing the present sets again does not change them', () => {
	const root = path.join(import.meta.dirname, '../../src/assets/words');
	const topics = readdirSync(root).flatMap(pair => JSON.parse(readFileSync(path.join(root, pair, 'topics.json'), 'utf8')).map(({ file }) => `${pair}/${file}`));

	for (const file of topics) {
		const text = readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');

		assert.equal(serializeSet(JSON.parse(text)), text, file);
	}
});
