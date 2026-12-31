import { useEffect, useState } from 'preact/hooks';

import { getJSON } from '@/lib/helpers.js';

/** Every topic of a pair with its words, or null until they are loaded. `enabled` puts it off until they are needed. */
export const useAllSets = (pairLang, topics, enabled) => {
	const [loaded, setLoaded] = useState({ topics: null, sets: null });

	useEffect(() => {
		let cancelled = false;

		const fetchSets = async () => {
			const sets = await Promise.all(topics.map(async topic => ({ topic, words: (await getJSON({ pairLang, file: topic.file })).words })));

			if (!cancelled) {
				setLoaded({ topics, sets });
			}
		};

		if (enabled) {
			fetchSets();
		}

		return () => {
			cancelled = true;
		};
	}, [pairLang, topics, enabled]);

	return enabled && loaded.topics === topics ? loaded.sets : null;
};
