import assert from 'node:assert/strict';
import { test } from 'node:test';

import { matchGenders } from './genders.js';

const old = [{ word: 'pes', gender: 'M' }, { word: 'mačka', gender: 'F' }, { word: 'zviera', gender: 'N' }];
const genders = (items, words) => matchGenders(items, words).map(item => item.gender);

test('the same list keeps its genders', () => {
	assert.deepEqual(genders(old, ['pes', 'mačka', 'zviera']), ['M', 'F', 'N']);
});

test('a new word in the middle has no gender and does not move the others', () => {
	assert.deepEqual(genders(old, ['pes', 'rybka', 'mačka', 'zviera']), ['M', null, 'F', 'N']);
});

test('a removed word does not move the others', () => {
	assert.deepEqual(genders(old, ['mačka', 'zviera']), ['F', 'N']);
});

test('another order keeps the genders', () => {
	assert.deepEqual(genders(old, ['zviera', 'pes', 'mačka']), ['N', 'M', 'F']);
});

test('a corrected word keeps the gender and is reported', () => {
	assert.deepEqual(matchGenders(old, ['pes', 'mačička', 'zviera']), [{ gender: 'M' }, { gender: 'F', replaced: 'mačka' }, { gender: 'N' }]);
});

test('a corrected word keeps the gender after a new one and after another corrected one', () => {
	assert.deepEqual(genders(old, ['rybka', 'pes', 'mačička', 'zvieratko']), [null, 'M', 'F', 'N']);
});

test('words without a gender stay without it and are not reported', () => {
	assert.deepEqual(matchGenders([{ word: 'bežať', gender: null }, { word: 'spať' }, { word: 'jesť', gender: '' }], ['behať', 'spať', 'jesť']), [{ gender: null }, { gender: null }, { gender: null }]);
});

test('a new set has no genders', () => {
	assert.deepEqual(genders([], ['pes', 'mačka']), [null, null]);
});
