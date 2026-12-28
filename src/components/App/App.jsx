import { useEffect, useState } from 'preact/hooks';

import { themes, langs, pairLangs } from '@assets/settings.json';

import { getJSON, getTranslations, resolveLang } from '@/helpers.js';
import { TranslationContext } from '@/i18n.js';
import { shuffle, translationLang } from '@/learning.js';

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

	const [wordSet, setWordSet] = useState(null);
	const [topicsData, setTopicsData] = useState({ pairLang: null, topics: [] });
	const [translations, setTranslations] = useState({});

	const { topics } = topicsData;
	const [lang] = langState;
	const [pairLang] = pairLangState;
	const file = topicsData.pairLang === pairLang ? topics[topicState[0]]?.file : undefined; // the old topics stay until the new ones load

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
			const { langs, words } = await getJSON({ pairLang, file });

			if (!cancelled) {
				setWordSet({ id: `${pairLang}/${file}`, langs, words: shuffle(words) });
			}
		};

		if (file) {
			fetchData();
		}

		return () => {
			cancelled = true;
		};
	}, [pairLang, file]);

	useEffect(() => {
		let cancelled = false;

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
	}, [pairLang]);

	const menuProps = { themeState, langState, pairLangState, topicState, learnTypeState, topics };
	const ready = wordSet?.id === `${pairLang}/${file}` && wordSet.langs.includes(lang);
	const LearnType = [FlipCards, TranslationQuiz][learnTypeState[0]];

	return (
		<TranslationContext.Provider value={translations}>
			<div class="app-holder">
				<Menu {...menuProps} />
				{ready && LearnType && (
					// The key starts a mode from the first word when the set or the language changes.
					<LearnType key={`${wordSet.id} ${lang}`} words={wordSet.words} from={lang} to={translationLang(wordSet.langs, lang)} />
				)}
			</div>
		</TranslationContext.Provider>
	);
};

export default App;
