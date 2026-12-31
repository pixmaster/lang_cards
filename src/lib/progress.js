// What the app remembers about the words and which words it shows next. Without Preact, storage and timers.
// Tests: progress.test.js.

const INTERVALS = [0, 1, 3, 7, 18, 30]; // in how many days a word of this level comes back
const LEARNED = INTERVALS.length - 1;
const ROUND = 15;
const SHORTEST_ROUND = 5; // fewer words than this are added to the round before
const RETURN_AFTER = 3; // cards between a wrong answer and the same word again

/** The number of the day by the local clock: a word comes back in the morning, not at the hour of the last answer. */
export const dayNumber = (date = new Date()) => Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 86400000);

/** The word together with its translation, always in the order of the pair. */
export const wordKey = (word, pairLang) => pairLang.split('-').map(code => word[code].word).join('|');

/**
 * The record of a word after an answer. A right answer before the day comes changes nothing: a word is learned by
 * remembering it on different days, not several times in a row.
 */
export const updateRecord = (record, known, today) => {
	if (!known) {
		return { level: 0, due: today };
	}
	if (record && record.due > today) {
		return record;
	}
	const level = Math.min((record?.level ?? 0) + 1, LEARNED);

	return { level, due: today + INTERVALS[level] };
};

/** `done` is from 0 to 1 and grows with every step, `learned` only when a word has gone all the way. */
export const topicProgress = (words, recordOf, today) => {
	const records = words.map(recordOf).filter(Boolean);

	return {
		total: words.length,
		fresh: words.length - records.length,
		due: records.filter(({ due }) => due <= today).length,
		learned: records.filter(({ level }) => level === LEARNED).length,
		done: records.reduce((sum, { level }) => sum + level, 0) / (LEARNED * words.length)
	};
};

/** The words of all the topics that have been answered at least once. The words to review are among them. */
export const startedWords = (sets, recordOf) => sets.flatMap(({ words }) => words).filter(word => recordOf(word));

/**
 * The topic to offer after a round: the next one in the list that has new words or words to review, and after the last
 * the first. When there is none, simply the next one. A review is not a topic, so after it the current topic may come too.
 * `wordsOf` has the words by the file of the set; a topic that is not in it yet is offered as it is.
 */
export const nextTopic = (topics, current, { reviewing, wordsOf, recordOf, today }) => {
	const at = topics.findIndex(({ file }) => file === current);
	const queue = [...topics.slice(at), ...topics.slice(0, at)].slice(reviewing ? 0 : 1);
	const hasWork = ({ file }) => {
		if (!wordsOf[file]) {
			return true;
		}
		const { fresh, due } = topicProgress(wordsOf[file], recordOf, today);

		return fresh + due > 0;
	};

	return queue.find(hasWork) ?? queue[0];
};

/**
 * First the words that are due, then the new ones. When there are none, any others: learning never has to stop. A round
 * has words of one block, chosen at random. The chance is the same for all, otherwise a few phrases to review would hardly
 * ever come while there are many new words.
 */
const pickWords = (queue, recordOf, today, blockOf) => {
	const due = queue.filter(word => recordOf(word)?.due <= today);
	const fresh = queue.filter(word => !recordOf(word));
	const candidates = due.length + fresh.length ? [...due, ...fresh] : queue;
	const blocks = [...new Set(candidates.map(blockOf))];
	const block = blocks[Math.floor(Math.random() * blocks.length)];
	const waiting = candidates.filter(word => blockOf(word) === block);

	return waiting.slice(0, waiting.length < ROUND + SHORTEST_ROUND ? waiting.length : ROUND);
};

/**
 * A round: the cards to go through, the position among them and all the words of the topic, the last shown at the end.
 * `blockOf` gives the block of a word, if there are several, such as words and phrases.
 */
export const startRound = (queue, recordOf, today, blockOf = () => null) => ({
	queue,
	blockOf,
	cards: pickWords(queue, recordOf, today, blockOf).map(word => ({ word })),
	position: 0
});

export const nextRound = ({ queue, blockOf, cards }, recordOf, today) => {
	const shown = new Set(cards.map(({ word }) => word));

	return startRound([...queue.filter(word => !shown.has(word)), ...shown], recordOf, today, blockOf);
};

/**
 * Answers the current card. A word that was not known comes again in this round. A second answer to the same card
 * replaces the first one, as if it had not been given: this is how a wrong tap is corrected.
 */
export const answerCard = (round, recordOf, known, today) => {
	const { cards, position } = round;
	const card = cards[position];
	const { word } = card;
	const before = 'known' in card ? card.before : recordOf(word);
	const rest = cards.slice(position + 1).filter(item => item.word !== word || 'known' in item);

	if (!known) {
		rest.splice(RETURN_AFTER, 0, { word });
	}

	return {
		round: { ...round, cards: [...cards.slice(0, position), { word, known, before }, ...rest] },
		record: updateRecord(before, known, today)
	};
};

/** How many of the answered words were known at once. */
export const roundResult = ({ cards }) => {
	const answers = new Map();

	for (const { word, known } of cards) {
		if (known !== undefined && !answers.has(word)) {
			answers.set(word, known);
		}
	}

	return { total: answers.size, known: [...answers.values()].filter(Boolean).length };
};
