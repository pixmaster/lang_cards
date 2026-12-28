import { useEffect, useState } from 'preact/hooks';

import { themes, langs, pairLangs } from '@assets/settings.json';

import { getJSON, getTranslations, resolveLang, shuffle } from '@/helpers.js';
import { TranslationContext } from '@/i18n.js';

import './style.css';

import Menu from '@components/Menu';
import FlipCards from '@components/FlipCards';
import TranslationQuiz from '@components/TranslationQuiz';

const initialAppTheme = localStorage.getItem('app-theme') || themes[0];
const savedPairLang = localStorage.getItem('app-lang-pair');
const initialAppPairLang = pairLangs.includes(savedPairLang) ? savedPairLang : pairLangs[0];
const initialAppLang = resolveLang(localStorage.getItem('app-lang') || langs[0], initialAppPairLang);
const initialAppLearnType = JSON.parse(localStorage.getItem('app-learn-type')) || 0;
const initialAppTopic = JSON.parse(localStorage.getItem('app-topic')) || 0;

const App = () => {
	const themeState = useState(initialAppTheme);
	const langState = useState(initialAppLang);
	const pairLangState = useState(initialAppPairLang);
	const learnTypeState = useState(initialAppLearnType);
	const topicState = useState(initialAppTopic);

	const [libData, setLibData] = useState(null);
	const [wordIndexes, setWordIndexes] = useState([]);
	const [topicsData, setTopicsData] = useState({ pairLang: null, topics: [] });
	const [translations, setTranslations] = useState({});
	const [loading, setLoading] = useState(true);

	const { topics } = topicsData;

	useEffect(() => {
		document.body.classList.add(`theme-${themeState[0]}`);
	}, [themeState[0]]);

	useEffect(() => {
		const fetchTranslations = async () => {
			setTranslations(await getTranslations(langState[0]));
		};

		fetchTranslations();
	}, [langState[0]]);

	useEffect(() => {
		let cancelled = false;

		const fetchData = async () => {
			const libData = await getJSON({ pairLang: topicsData.pairLang, file: topics[topicState[0]].file });

			if (cancelled) {
				return;
			}

			const wordIndexes = libData.words.map((_, index) => index);

			setWordIndexes(shuffle(wordIndexes));
			setLibData(libData);
			setLoading(false);
		};

		// Topics of the previous pair stay in state until the new list is loaded.
		if (topicsData.pairLang === pairLangState[0] && topics[topicState[0]]?.file) {
			setLoading(true);
			fetchData();
		}

		return () => {
			cancelled = true;
		};
	}, [topicsData, topicState[0]]);

	useEffect(() => {
		let cancelled = false;
		const pairLang = pairLangState[0];

		const fetchData = async () => {
			const topics = await getJSON({ pairLang, file: 'topics.json' });

			if (cancelled) {
				return;
			}

			// The saved topic may not exist in this pair.
			if (!topics[topicState[0]]) {
				topicState[1](0);
				localStorage.setItem('app-topic', 0);
			}

			setTopicsData({ pairLang, topics });
		};

		fetchData();

		return () => {
			cancelled = true;
		};
	}, [pairLangState[0]]);

	const menuProps = { themeState, langState, pairLangState, topicState, learnTypeState, topics };
	const ready = !loading && libData?.langs.includes(langState[0]);
	const cardProps = { langs: libData?.langs, words: libData?.words, wordIndexes, lang: langState[0] };

	return (
		<TranslationContext.Provider value={translations}>
			<div class="app-holder">
				<Menu {...menuProps} />
				{ready && learnTypeState[0] === 0 && <FlipCards {...cardProps} />}
				{ready && learnTypeState[0] === 1 && <TranslationQuiz {...cardProps} />}
			</div>
		</TranslationContext.Provider>
	);
};

export default App;
