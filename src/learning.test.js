import assert from 'node:assert/strict';
import { test } from 'node:test';

import { movePosition, pickVariants, shuffle, translationLang } from './learning.js';

const toWords = pairs => pairs.map(([ru, sk]) => ({ ru: { word: ru }, sk: { word: sk } }));
const letters = toWords([['а', 'a'], ['б', 'b'], ['в', 'v'], ['г', 'g'], ['д', 'd'], ['е', 'e']]);

// The functions are random, so a rule is checked many times.
const repeat = (check) => {
	for (let i = 0; i < 200; i++) {
		check();
	}
};

test('shuffle keeps every item and does not change the original', () => {
	const items = [1, 2, 3, 4, 5];

	repeat(() => assert.deepEqual(shuffle(items).sort(), [1, 2, 3, 4, 5]));
	assert.deepEqual(items, [1, 2, 3, 4, 5]);
});

test('translationLang is the other language of the pair', () => {
	assert.equal(translationLang(['ru', 'sk'], 'ru'), 'sk');
	assert.equal(translationLang(['ru', 'sk'], 'sk'), 'ru');
});

test('movePosition goes in a circle', () => {
	assert.equal(movePosition(0, 1, 3), 1);
	assert.equal(movePosition(2, 1, 3), 0);
	assert.equal(movePosition(0, -1, 3), 2);
	assert.equal(movePosition(0, 1, 1), 0);
});

test('pickVariants gives four different words, the right one among them', () => {
	repeat(() => {
		const variants = pickVariants(letters, letters[2], { from: 'ru', to: 'sk' });

		assert.equal(variants.length, 4);
		assert.equal(new Set(variants).size, 4);
		assert.ok(variants.includes(letters[2]));
	});
});

test('pickVariants does not always put the right word in the same place', () => {
	const places = new Set();

	repeat(() => places.add(pickVariants(letters, letters[0], { from: 'ru', to: 'sk' }).indexOf(letters[0])));
	assert.equal(places.size, 4);
});

test('pickVariants does not offer the same answer twice', () => {
	const words = toWords([['Сколько времени?', 'Koľko je hodín?'], ['Который час?', 'Koľko je hodín?'], ['да', 'áno'], ['нет', 'nie']]);

	repeat(() => {
		const answers = pickVariants(words, words[0], { from: 'ru', to: 'sk' }).map(item => item.sk.word);

		assert.equal(new Set(answers).size, answers.length);
	});
});

test('pickVariants does not offer another right answer to the same question', () => {
	const words = toWords([['выход', 'východ'], ['восток', 'východ'], ['да', 'áno'], ['нет', 'nie']]);

	repeat(() => assert.ok(!pickVariants(words, words[0], { from: 'sk', to: 'ru' }).includes(words[1])));
});

test('pickVariants offers what there is in a short set', () => {
	assert.equal(pickVariants(letters.slice(0, 2), letters[0], { from: 'ru', to: 'sk' }).length, 2);
});
