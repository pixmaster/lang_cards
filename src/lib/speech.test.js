import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

import { canBeHeard, isSaid } from './speech.js';

const folder = path.join(import.meta.dirname, '../assets/words/ru-sk');
const texts = readdirSync(folder)
	.filter(file => file.endsWith('.json') && file !== 'topics.json')
	.flatMap(file => JSON.parse(readFileSync(path.join(folder, file), 'utf8')).words.map(({ sk }) => sk.word));

test('capitals, punctuation and spaces do not matter', () => {
	assert.ok(isSaid('Mačka.', 'mačka'));
	assert.ok(isSaid('Check in', 'check-in'));
	assert.ok(isSaid('Ako sa máte', 'Ako sa máte?'));
});

test('in a word every letter counts', () => {
	assert.ok(!isSaid('koza', 'koža'));
	assert.ok(!isSaid('byt', 'byť'));
	assert.ok(!isSaid('šesť', 'šestnásť'));
	assert.ok(!isSaid('pes', 'mačka'));
});

test('silence is not an answer', () => {
	assert.ok(!isSaid('', 'mačka'));
	assert.ok(!isSaid(' ... ', 'Oproti ...'));
});

test('any of the synonyms will do, or all of them', () => {
	assert.ok(isSaid('gauč', 'sedačka / gauč'));
	assert.ok(isSaid('Sedačka.', 'sedačka / gauč'));
	assert.ok(isSaid('sedačka, gauč', 'sedačka / gauč'));
	assert.ok(!isSaid('stôl', 'sedačka / gauč'));
});

test('what is in brackets may be left out or said alone', () => {
	assert.ok(isSaid('zoologická záhrada', 'zoologická záhrada (ZOO)'));
	assert.ok(isSaid('ZOO', 'zoologická záhrada (ZOO)'));
	assert.ok(!isSaid('záhrada', 'zoologická záhrada (ZOO)'));
});

test('anything may stand for the dots', () => {
	assert.ok(isSaid('Koľko zastávok je do centra?', 'Koľko zastávok je do ...?'));
	assert.ok(isSaid('Koľko zastávok je do', 'Koľko zastávok je do ...?'));
	assert.ok(isSaid('Jeden lístok do Bratislavy, prosím', 'Jeden lístok do ..., prosím'));
	assert.ok(!isSaid('Jeden lístok do Bratislavy', 'Jeden lístok do ..., prosím'));
});

test('a number may be written in digits', () => {
	assert.ok(isSaid('80', 'osemdesiat'));
	assert.ok(isSaid('21.', 'dvadsaťjeden'));
	assert.ok(isSaid('105', 'stopäť'));
	assert.ok(isSaid('1000', 'tisíc'));
	assert.ok(isSaid('Dom bol postavený v roku tisícdeväťstopäťdesiat', 'Dom bol postavený v roku 1950'));
	assert.ok(!isSaid('18', 'osemdesiat'));
});

test('a long phrase may have a wrong letter in ten, but not another word', () => {
	assert.ok(isSaid('Počasie je také že je od obeda akoby nos', 'Počasie je také, že je od obeda akoby noc'));
	assert.ok(!isSaid('Mám dnes večer čas', 'Nemám dnes večer čas'));
});

test('only a word of one letter cannot be heard', () => {
	assert.deepEqual(['z', 'v', 's'].filter(canBeHeard), []);
	assert.deepEqual(texts.filter(text => text.length > 1 && !canBeHeard(text)), []);
});

test('every text of the pair is right when it is said as it is written', () => {
	assert.ok(texts.length > 1000);
	assert.deepEqual(texts.filter(text => !isSaid(text, text)), []);
});
