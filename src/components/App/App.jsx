import { useEffect, useState } from 'preact/hooks';

import { themes, langs, pairLangs } from '@assets/settings.json';

import { getJSON, getTranslations, shuffle } from '@/helpers.js';
import { TranslationContext } from '@/i18n.js';

import './style.css';

import Menu from '@components/Menu';
import FlipCards from '@components/FlipCards';
import TranslationQuiz from '@components/TranslationQuiz';

const initialAppTheme = localStorage.getItem('app-theme') || themes[0];
const initialAppLang = localStorage.getItem('app-lang') || langs[0];
const initialAppPairLang = localStorage.getItem('app-lang-pair') || pairLangs[0];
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
	const [topics, setTopics] = useState([]);
	const [translations, setTranslations] = useState({});
	const [loading, setLoading] = useState(true);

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
		const fetchData = async () => {
			const libData = await getJSON({ pairLang: pairLangState[0], file: topics[topicState[0]].file });
			const wordIndexes = libData.words.map((_, index) => index);

			setWordIndexes(shuffle(wordIndexes));
			setLibData(libData);
			setLoading(false);
		};

		if (topics.length && topics[topicState[0]]?.file) {
			setLoading(true);
			fetchData();
		}
	}, [topics, topicState[0]]);

	useEffect(() => {
		const fetchData = async () => {
			const topics = await getJSON({ pairLang: pairLangState[0], file: 'topics.json' });

			setTopics(topics);
		};

		fetchData();
	}, [pairLangState[0]]);

	const menuProps = { themeState, langState, pairLangState, topicState, learnTypeState, topics };
	const cardProps = { langs: libData?.langs, words: libData?.words, wordIndexes, lang: langState[0] };

	return (
		<TranslationContext.Provider value={translations}>
			<div class="app-holder">
				<Menu {...menuProps} />
				{!loading && libData && learnTypeState[0] === 0 && <FlipCards {...cardProps} />}
				{!loading && libData && learnTypeState[0] === 1 && <TranslationQuiz {...cardProps} />}
			</div>
		</TranslationContext.Provider>
	);
};

export default App;
