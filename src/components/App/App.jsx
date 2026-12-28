import { useEffect, useState } from 'preact/hooks';

import { themes, langs, pairLangs, learnTypes } from '@assets/settings.json';

import { getJSON, getTranslations, groupOf, resolveLang, topicTitle } from '@/helpers.js';
import { TranslationContext } from '@/i18n.js';
import { shuffle, translationLang } from '@/learning.js';
import { useSaved } from '@/useSaved.js';

import './style.css';

import FlipCards from '@components/FlipCards';
import Licenses from '@components/Licenses';
import Settings from '@components/Settings';
import TopBar from '@components/TopBar';
import TopicPicker from '@components/TopicPicker';
import TranslationQuiz from '@components/TranslationQuiz';

const oneOf = values => saved => (values.includes(saved) ? saved : values[0]);

const App = () => {
	const [theme, setTheme] = useSaved('app-theme', oneOf(themes));
	const [pairLang, setPairLang] = useSaved('app-lang-pair', oneOf(pairLangs));
	const [savedLang, setLang] = useSaved('app-lang', saved => saved); // the language of the questions
	const [uiLang, setUiLang] = useSaved('app-ui-lang', saved => (langs.includes(saved) ? saved : resolveLang(navigator.language.slice(0, 2), pairLang)));
	const [learnType, setLearnType] = useSaved('app-learn-type', saved => (learnTypes[saved] ? Number(saved) : 0));
	const [savedTopic, setTopic] = useSaved('app-topic', saved => saved); // the file of the set

	const [panel, setPanel] = useState(null);
	const [wordSet, setWordSet] = useState(null);
	const [topicsData, setTopicsData] = useState({ pairLang: null, topics: [] });
	const [translations, setTranslations] = useState(null);

	const { topics } = topicsData;
	const lang = resolveLang(savedLang, pairLang);
	const topic = topics.find(item => item.file === savedTopic) ?? topics[0]; // the saved one may not exist in this pair
	const file = topicsData.pairLang === pairLang ? topic?.file : undefined; // the old topics stay until the new ones load

	useEffect(() => {
		document.body.className = `theme-${theme}`;
	}, [theme]);

	useEffect(() => {
		let cancelled = false;

		const fetchTranslations = async () => {
			const translations = await getTranslations(uiLang);

			if (!cancelled) {
				document.documentElement.lang = uiLang;
				setTranslations(translations);
			}
		};

		fetchTranslations();

		return () => {
			cancelled = true;
		};
	}, [uiLang]);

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

			if (!cancelled) {
				setTopicsData({ pairLang, topics });
			}
		};

		fetchData();

		return () => {
			cancelled = true;
		};
	}, [pairLang]);

	if (!translations || !topic) {
		return null;
	}

	const to = translationLang(pairLang.split('-'), lang);
	const ready = wordSet?.id === `${pairLang}/${file}`;
	const LearnType = [FlipCards, TranslationQuiz][learnType];
	const closePanel = () => setPanel(null);
	const chooseTopic = (file) => {
		setTopic(file);
		closePanel();
	};

	return (
		<TranslationContext.Provider value={translations}>
			<div class="app-holder">
				<TopBar
					title={topicTitle(topic, uiLang)}
					group={groupOf(topic)}
					learnType={learnType}
					setLearnType={setLearnType}
					from={lang}
					to={to}
					swapLangs={() => setLang(to)}
					openTopics={() => setPanel('topics')}
					openSettings={() => setPanel('settings')}
				/>
				{ready && (
					// The key starts a mode from the first word when the set or the language changes.
					<LearnType key={`${wordSet.id} ${lang}`} words={wordSet.words} from={lang} to={to} />
				)}
			</div>
			{panel === 'topics' && <TopicPicker topics={topics} topic={topic} uiLang={uiLang} onChoose={chooseTopic} onClose={closePanel} />}
			{panel === 'settings' && (
				<Settings
					pairLang={pairLang}
					setPairLang={setPairLang}
					uiLang={uiLang}
					setUiLang={setUiLang}
					theme={theme}
					setTheme={setTheme}
					openLicenses={() => setPanel('licenses')}
					onClose={closePanel}
				/>
			)}
			{panel === 'licenses' && <Licenses onClose={() => setPanel('settings')} />}
		</TranslationContext.Provider>
	);
};

export default App;
