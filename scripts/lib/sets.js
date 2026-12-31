// The format of a file with words. Used by csv2json.js and by the server of the word editor. Tests: sets.test.js.

const toLine = fields => `{${fields.map(([key, value]) => `${JSON.stringify(key)}: ${value}`).join(', ')}}`;

/** A set as text, a word per line: this way git shows which words have changed. Only a set of phrases has `phrases`. */
export const serializeSet = ({ langs, title, group, phrases, words }) => {
	const lines = words.map((item) => {
		const translations = langs.map((lang) => {
			const { word = '', gender } = item[lang] ?? {};

			return [lang, toLine([['word', JSON.stringify(word)], ['gender', JSON.stringify(gender || null)]])];
		});

		return `    ${toLine(translations)}`;
	});

	return [
		'{',
		`  "langs":[${langs.map(lang => JSON.stringify(lang)).join(', ')}],`,
		`  "title": ${toLine(langs.map(lang => [lang, JSON.stringify(title?.[lang] ?? '')]))},`,
		`  "group": ${JSON.stringify(group ?? '')},`,
		...(phrases ? ['  "phrases": true,'] : []),
		...(lines.length ? ['  "words": [', lines.join(',\n'), '  ]'] : ['  "words": []']),
		'}',
		''
	].join('\n');
};
