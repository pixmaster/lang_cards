import assert from 'node:assert/strict';
import { test } from 'node:test';

import { answerCard, dayNumber, nextRound, nextTopic, roundResult, startedWords, startRound, topicProgress, updateRecord, wordKey } from './progress.js';

const TODAY = 20000;

const makeWords = count => Array.from({ length: count }, (_, i) => ({ ru: { word: `слово ${i}` }, sk: { word: `slovo ${i}` } }));
const recordsOf = (words, records = {}) => {
	const map = new Map(Object.entries(records).map(([i, record]) => [words[i], record]));

	return { recordOf: word => map.get(word), map };
};
const shown = round => round.cards.map(({ word }) => word);

/** Answers the cards one after another, as the app does it, and goes to the end of the round. */
const play = (round, map, answers, today = TODAY) => {
	let current = round;

	for (const known of answers) {
		const { round: answered, record } = answerCard(current, word => map.get(word), known, today);

		map.set(current.cards[current.position].word, record);
		current = { ...answered, position: answered.position + 1 };
	}

	return current;
};

test('dayNumber changes at local midnight', () => {
	const evening = dayNumber(new Date(2026, 11, 28, 23, 59));

	assert.equal(dayNumber(new Date(2026, 11, 28, 0, 0)), evening);
	assert.equal(dayNumber(new Date(2026, 11, 29, 0, 0)), evening + 1);
});

test('wordKey does not depend on the direction and tells meanings apart', () => {
	assert.equal(wordKey({ sk: { word: 'východ' }, ru: { word: 'выход' } }, 'ru-sk'), 'выход|východ');
	assert.notEqual(wordKey({ ru: { word: 'восток' }, sk: { word: 'východ' } }, 'ru-sk'), 'выход|východ');
});

test('a word is learned after five right answers, not sooner than in 29 days', () => {
	let record;
	const days = [];

	for (let day = TODAY; record?.level !== 5; day = record.due) {
		record = updateRecord(record, true, day);
		days.push(day - TODAY);
	}
	assert.deepEqual(days, [0, 1, 4, 11, 29]);
	assert.equal(record.due, TODAY + 29 + 30);
});

test('a learned word stays learned and comes back in a month', () => {
	assert.deepEqual(updateRecord({ level: 5, due: TODAY - 5 }, true, TODAY), { level: 5, due: TODAY + 30 });
});

test('a right answer ahead of time changes nothing, a wrong one always counts', () => {
	const record = { level: 2, due: TODAY + 2 };

	assert.equal(updateRecord(record, true, TODAY), record);
	assert.deepEqual(updateRecord(record, false, TODAY), { level: 0, due: TODAY });
});

test('a round has the words that are due first, then the new ones', () => {
	const words = makeWords(30);
	const { recordOf } = recordsOf(words, { 0: { level: 1, due: TODAY + 1 }, 20: { level: 1, due: TODAY }, 25: { level: 3, due: TODAY - 9 } });
	const round = shown(startRound(words, recordOf, TODAY));

	assert.equal(round.length, 15);
	assert.deepEqual(round.slice(0, 3), [words[20], words[25], words[1]]);
	assert.ok(!round.includes(words[0]));
});

test('a few last words do not become a round of their own', () => {
	const { recordOf } = recordsOf([]);

	assert.equal(startRound(makeWords(19), recordOf, TODAY).cards.length, 19);
	assert.equal(startRound(makeWords(20), recordOf, TODAY).cards.length, 15);
	assert.equal(startRound(makeWords(3), recordOf, TODAY).cards.length, 3);
});

test('rounds go on when every word is done for today, and show all the words in turn', () => {
	const words = makeWords(40);
	const { recordOf } = recordsOf(words, Object.fromEntries(words.map((_, i) => [i, { level: 2, due: TODAY + 3 }])));
	const seen = new Set();
	let round = startRound(words, recordOf, TODAY);

	for (let i = 0; i < 3; i++) {
		assert.equal(round.cards.length, 15);
		shown(round).forEach(word => seen.add(word));
		round = nextRound(round, recordOf, TODAY);
	}
	assert.equal(seen.size, 40);
});

test('skipped words do not come again before the others', () => {
	const words = makeWords(40);
	const { recordOf } = recordsOf(words);
	const first = startRound(words, recordOf, TODAY);
	const second = nextRound(first, recordOf, TODAY);

	assert.ok(shown(second).every(word => !shown(first).includes(word)));
});

test('a round has either words or phrases, chosen at random', () => {
	const words = makeWords(100);
	const { recordOf } = recordsOf(words);
	const blockOf = word => (words.indexOf(word) < 80 ? 'words' : 'phrases');
	const chosen = { words: 0, phrases: 0 };

	for (let i = 0; i < 200; i++) {
		const blocks = new Set(shown(startRound(words, recordOf, TODAY, blockOf)).map(blockOf));

		assert.equal(blocks.size, 1);
		chosen[[...blocks][0]]++;
	}
	// The same chance, although there are fewer phrases: about 100 of 200, and less than 50 practically never happens.
	assert.ok(chosen.words > 50 && chosen.phrases > 50, JSON.stringify(chosen));
});

test('answered words do not come again until all are seen, also after a restart, whatever the rounds have', () => {
	const words = makeWords(60);
	const { map, recordOf } = recordsOf(words);
	const blockOf = word => (words.indexOf(word) < 50 ? 'words' : 'phrases');
	let round = startRound(words, recordOf, TODAY, blockOf);
	let rounds = 0;

	for (; map.size < 60; rounds++) {
		assert.equal(new Set(shown(round).map(blockOf)).size, 1);
		assert.ok(shown(round).every(word => !map.has(word)));
		const ended = play(round, map, round.cards.map(() => true));

		// After every second round the app is opened again: it knows only the saved answers, and the order is another.
		round = rounds % 2 ? startRound([...words].reverse(), recordOf, TODAY, blockOf) : nextRound(ended, recordOf, TODAY);
	}
	assert.equal(rounds, 5); // four of words, 15, 15, 15 and 5, and one of phrases: when they are over, the words go on
});

test('a word that was not known comes again after three others, until it is known', () => {
	const words = makeWords(6);
	const { map, recordOf } = recordsOf(words);
	let round = play(startRound(words, recordOf, TODAY), map, [false, true, true, true]);

	assert.deepEqual(shown(round), [0, 1, 2, 3, 0, 4, 5].map(i => words[i]));

	round = play(round, map, [false, true, true, true]);
	assert.equal(round.position, round.cards.length);
	assert.deepEqual(map.get(words[0]), { level: 1, due: TODAY + 1 });
	assert.deepEqual(roundResult(round), { known: 5, total: 6 });
});

test('the last word comes again too', () => {
	const words = makeWords(2);
	const { map, recordOf } = recordsOf(words);

	assert.deepEqual(shown(play(startRound(words, recordOf, TODAY), map, [true, false])), [words[0], words[1], words[1]]);
});

test('a second answer to a card replaces the first one', () => {
	const words = makeWords(6);
	const { map, recordOf } = recordsOf(words, { 0: { level: 3, due: TODAY } });
	const wrong = play(startRound(words, recordOf, TODAY), map, [false]);
	const right = play({ ...wrong, position: 0 }, map, [true]);

	assert.deepEqual(map.get(words[0]), { level: 4, due: TODAY + 18 });
	assert.deepEqual(shown(right), words);
	assert.deepEqual(roundResult(right), { known: 1, total: 1 });
});

test('topicProgress counts new, due and learned words', () => {
	const words = makeWords(4);
	const { recordOf } = recordsOf(words, { 0: { level: 5, due: TODAY + 20 }, 1: { level: 0, due: TODAY }, 2: { level: 2, due: TODAY + 1 } });

	assert.deepEqual(topicProgress(words, recordOf, TODAY), { total: 4, fresh: 1, due: 1, learned: 1, done: 7 / 20 });
});

test('the next topic is the next one in the list with something to do, and the first one comes after the last', () => {
	const words = makeWords(8);
	const topics = ['a', 'b', 'c', 'd'].map(file => ({ file }));
	const wordsOf = Object.fromEntries(topics.map(({ file }, i) => [file, words.slice(i * 2, i * 2 + 2)]));
	const waiting = { level: 2, due: TODAY + 1 };
	const next = (current, records) => nextTopic(topics, current, { wordsOf, recordOf: recordsOf(words, records).recordOf, today: TODAY }).file;

	assert.equal(next('a', {}), 'b');
	assert.equal(next('d', {}), 'a');
	assert.equal(next('a', { 2: waiting, 3: waiting }), 'c');
	assert.equal(next('a', { 2: waiting }), 'b');
	assert.equal(next('a', { 2: waiting, 3: { level: 1, due: TODAY } }), 'b');
	assert.equal(next('c', { 0: waiting, 1: waiting, 6: waiting, 7: waiting }), 'b');
});

test('there is always a next topic, except when the topic is the only one', () => {
	const words = makeWords(4);
	const topics = [{ file: 'a' }, { file: 'b' }];
	const { recordOf } = recordsOf(words, Object.fromEntries(words.map((_, i) => [i, { level: 4, due: TODAY + 9 }])));
	const known = { wordsOf: { a: words.slice(0, 2), b: words.slice(2) }, recordOf, today: TODAY };

	assert.equal(nextTopic(topics, 'a', known).file, 'b');
	assert.equal(nextTopic(topics, 'a', { ...known, wordsOf: {} }).file, 'b'); // the words are not loaded yet
	assert.equal(nextTopic([{ file: 'a' }], 'a', known), undefined);
});

test('after a review comes the current topic, if there is something to do in it', () => {
	const words = makeWords(4);
	const topics = [{ file: 'a' }, { file: 'b' }];
	const wordsOf = { a: words.slice(0, 2), b: words.slice(2) };
	const next = records => nextTopic(topics, 'a', { reviewing: true, wordsOf, recordOf: recordsOf(words, records).recordOf, today: TODAY }).file;

	assert.equal(next({ 0: { level: 1, due: TODAY + 1 } }), 'a');
	assert.equal(next({ 0: { level: 1, due: TODAY + 1 }, 1: { level: 1, due: TODAY + 1 } }), 'b');
});

test('a review takes the words that are due from all topics, then goes on with the other started ones, never with new ones', () => {
	const words = makeWords(12);
	const { map, recordOf } = recordsOf(words, { 1: { level: 1, due: TODAY }, 2: { level: 2, due: TODAY + 1 }, 7: { level: 0, due: TODAY - 1 } });
	const started = startedWords([{ words: words.slice(0, 6) }, { words: words.slice(6) }], recordOf);

	assert.deepEqual(started, [words[1], words[2], words[7]]);

	const round = startRound(started, recordOf, TODAY);

	assert.deepEqual(shown(round), [words[1], words[7]]);
	assert.deepEqual(shown(nextRound(play(round, map, [true, true]), recordOf, TODAY)), [words[2], words[1], words[7]]);
});
