// Whether the recognized speech is the text of a card. Only for Slovak. Without Preact, sound and timers.
// Tests: speech.test.js.

const ONES = [
	'nula', 'jeden', 'dva', 'tri', 'štyri', 'päť', 'šesť', 'sedem', 'osem', 'deväť', 'desať', 'jedenásť', 'dvanásť', 'trinásť',
	'štrnásť', 'pätnásť', 'šestnásť', 'sedemnásť', 'osemnásť', 'devätnásť'
];
const TENS = ['', '', 'dvadsať', 'tridsať', 'štyridsať', 'päťdesiat', 'šesťdesiat', 'sedemdesiat', 'osemdesiat', 'deväťdesiat'];
const LONG_TEXT = 4; // words; in a shorter text every letter counts
const LETTERS_PER_MISTAKE = 10;

/** The recognizer may write "80" for "osemdesiat". */
const numberInWords = (number) => {
	const rest = base => (number % base ? numberInWords(number % base) : '');
	const many = count => ({ 1: '', 2: 'dve' }[count] ?? ONES[count]);

	if (number < 20) {
		return ONES[number];
	}
	if (number < 100) {
		return TENS[Math.floor(number / 10)] + rest(10);
	}
	if (number < 1000) {
		return `${many(Math.floor(number / 100))}sto${rest(100)}`;
	}

	return number < 10000 ? `${many(Math.floor(number / 1000))}tisíc${rest(1000)}` : String(number);
};

/** Only the letters, without spaces: the recognizer may write a word in two, or "checkin" for "check-in". */
const lettersOf = text => text
	.normalize('NFC')
	.toLowerCase()
	.replace(/\d+/g, digits => numberInWords(Number(digits)))
	.replace(/[^\p{L}\d]+/gu, '');

/** One sound, as in «z», is never heard as a word, only when its letter is named: "zet". */
export const canBeHeard = text => lettersOf(text).length > 1;

/** How many letters have to be changed, added or removed. */
const distance = (a, b) => {
	let row = Array.from({ length: b.length + 1 }, (_, i) => i);

	for (let i = 1; i <= a.length; i++) {
		const next = [i];

		for (let j = 1; j <= b.length; j++) {
			next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
		}
		row = next;
	}

	return row[b.length];
};

/** "sedačka / gauč" is either of them or both, "brána (gate)" is the word with what is in brackets, without it, or only that. */
const variantsOf = text => [text, ...text.split('/')]
	.flatMap(part => [part, part.replace(/\([^)]*\)/g, ''), ...[...part.matchAll(/\(([^)]*)\)/g)].map(([, inside]) => inside)]);

const isVariantSaid = (heard, variant) => {
	const parts = variant.split(/\.{2,}|…/).map(lettersOf);

	if (!parts.some(Boolean)) {
		return false;
	}
	// "Koľko zastávok je do ...?": anything may be said instead of the dots, or nothing.
	if (parts.length > 1) {
		return new RegExp(`^${parts.join('.*')}$`, 'u').test(heard);
	}

	const isLong = variant.trim().split(/\s+/).length >= LONG_TEXT;
	const allowed = isLong ? Math.floor(parts[0].length / LETTERS_PER_MISTAKE) : 0;

	return distance(heard, parts[0]) <= allowed;
};

/** `heard` is what the recognizer wrote, `text` what is on the card. In a long phrase a few wrong letters are forgiven. */
export const isSaid = (heard, text) => {
	const letters = lettersOf(heard);

	return letters !== '' && variantsOf(text).some(variant => isVariantSaid(letters, variant));
};
