import { useState } from 'preact/hooks';

import { pairLangs, learnTypes } from '@assets/settings.json';

import { useProgress } from '@/hooks/useProgress.js';
import { useSaved } from '@/hooks/useSaved.js';
import { oneOf, resolveLang } from '@/lib/helpers.js';

/**
 * What has been chosen and learned in one of the scopes: by topics or all words. They share nothing, so the keys in
 * localStorage of each start with its own `prefix`.
 */
export const useChoices = (prefix) => {
	const [pairLang, setPairLang] = useSaved(`${prefix}-lang-pair`, oneOf(pairLangs));
	const [savedLang, setLang] = useSaved(`${prefix}-lang`, saved => saved); // the language of the questions
	const [learnType, setLearnType] = useSaved(`${prefix}-learn-type`, saved => (learnTypes[saved] ? Number(saved) : 0));
	const [reviewing, setReviewing] = useState(false); // the words to review, from all topics, instead of one topic
	const progress = useProgress(`${prefix}-progress-${pairLang}`, pairLang);

	return {
		pairLang, setPairLang, learnType, setLearnType, reviewing, setReviewing, progress, setLang,
		lang: resolveLang(savedLang, pairLang)
	};
};
