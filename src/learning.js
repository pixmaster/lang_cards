// Learning logic, without Preact and without timers. Tests: learning.test.js.

export const shuffle = (items) => {
	const shuffled = [...items];

	for (let i = shuffled.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));

		[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
	}

	return shuffled;
};

/** The language a word is translated into. */
export const translationLang = (langs, lang) => langs.find(code => code !== lang);

/** Moves through the words in a circle: after the last one comes the first. */
export const movePosition = (position, step, count) => (position + step + count) % count;

/**
 * The right word and several others to choose from, in random order. Leaves out words that would make the question
 * unfair: with the same question ("карта" in two meanings) or with an answer that is already among the variants.
 */
export const pickVariants = (words, word, { from, to, count = 4 }) => {
	const variants = [word];

	for (const other of shuffle(words)) {
		const sameQuestion = other[from].word === word[from].word;
		const sameAnswer = variants.some(variant => variant[to].word === other[to].word);

		if (variants.length < count && !sameQuestion && !sameAnswer) {
			variants.push(other);
		}
	}

	return shuffle(variants);
};
