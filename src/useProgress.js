import { useMemo, useState } from 'preact/hooks';

import { wordKey } from '@/progress.js';

const read = (key) => {
	try {
		return JSON.parse(localStorage.getItem(key)) ?? {};
	} catch {
		return {}; // a damaged record must not keep the app from starting
	}
};

/** What is known about the words of a pair, apart for each language of the questions. Kept in localStorage. */
export const useProgress = (pairLang) => {
	const key = `app-progress-${pairLang}`;
	const [version, setVersion] = useState(0);
	const [resets, setResets] = useState(0);
	const saved = useMemo(() => read(key), [key, version]);

	return {
		resets,
		isEmpty: !Object.keys(saved).length,
		recordOf: (word, lang) => saved[wordKey(word, pairLang)]?.[lang],
		save: (word, lang, record) => {
			const latest = read(key); // the app may be open in another tab too
			const id = wordKey(word, pairLang);

			localStorage.setItem(key, JSON.stringify({ ...latest, [id]: { ...latest[id], [lang]: record } }));
			setVersion(value => value + 1);
		},
		reset: () => {
			localStorage.removeItem(key);
			setVersion(value => value + 1);
			setResets(value => value + 1);
		}
	};
};
