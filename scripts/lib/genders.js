// Used by csv2json.js and by the word editor, in the browser. Tests: genders.test.js.

/**
 * Genders for a new list of words in one language: a list from a table has none. A word keeps its gender wherever it
 * has moved. A new word that stands where an old one has disappeared is a correction: it takes the gender of the old
 * word, and `replaced` tells which one, because another word may have another gender.
 * @param {{ word: string, gender?: string | null }[]} oldItems
 * @param {string[]} newWords
 * @returns {{ gender: string | null, replaced?: string }[]}
 */
export const matchGenders = (oldItems, newWords) => {
	const kept = new Set(newWords);
	let next = 0; // the old word after the one matched last

	return newWords.map((word) => {
		const same = oldItems[next]?.word === word ? next : oldItems.findIndex(item => item.word === word);

		if (same >= 0) {
			next = same + 1;

			return { gender: oldItems[same].gender || null };
		}

		const old = oldItems[next];

		if (!old || kept.has(old.word)) {
			return { gender: null };
		}
		next++;

		return old.gender ? { gender: old.gender, replaced: old.word } : { gender: null };
	});
};
