import { useEffect, useMemo, useState } from 'preact/hooks';

import { themes, langs, pairLangs, learnTypes } from '@assets/settings.json';

import { getJSON, getTranslations, groupOf, resolveLang, sortTopics, topicTitle } from '@/helpers.js';
import { TranslationContext } from '@/i18n.js';
import { shuffle, translationLang } from '@/learning.js';
import { dayNumber, nextTopic, startedWords } from '@/progress.js';
import { useAllSets } from '@/useAllSets.js';
import { useProgress } from '@/useProgress.js';
import { useSaved } from '@/useSaved.js';

import './style.css';

import FlipCards from '@components/FlipCards';
import Licenses from '@components/Licenses';
import Round from '@components/Round';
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
	const progress = useProgress(pairLang);

	const [panel, setPanel] = useState(null);
	const [reviewing, setReviewing] = useState(false); // the words to review, from all topics, instead of one topic
	const [wordSet, setWordSet] = useState(null);
	const [topicsData, setTopicsData] = useState({ pairLang: null, topics: [] });
	const [translations, setTranslations] = useState(null);

	const { topics } = topicsData;
	const lang = resolveLang(savedLang, pairLang);
	const topic = topics.find(item => item.file === savedTopic) ?? topics[0]; // the saved one may not exist in this pair
	const file = topicsData.pairLang === pairLang ? topic?.file : undefined; // the old topics stay until the new ones load
	const recordOf = word => progress.recordOf(word, lang);
	const allSets = useAllSets(pairLang, topics, topicsData.pairLang === pairLang && !progress.isEmpty);

	// Does not depend on the answers: they must not change the list while it is reviewed.
	const review = useMemo(() => reviewing && allSets && {
		words: shuffle(startedWords(allSets, recordOf)),
		setOf: new Map(allSets.flatMap(set => set.words.map(word => [word, set])))
	}, [reviewing, allSets, lang]);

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
	const closePanel = () => setPanel(null);
	const chooseTopic = (file) => {
		setTopic(file);
		setReviewing(false);
		closePanel();
	};
	const startReview = () => {
		setReviewing(true);
		closePanel();
	};
	const choosePair = (pair) => {
		setPairLang(pair);
		setReviewing(false);
	};
	const resetProgress = () => {
		progress.reset();
		setReviewing(false);
	};
	const swapLangs = () => {
		setLang(to);
		// The other direction has progress of its own, and there may be nothing to review.
		setReviewing(Boolean(review) && startedWords(allSets, word => progress.recordOf(word, to)).length > 0);
	};

	const next = nextTopic(sortTopics(topics, uiLang), topic.file, {
		reviewing: Boolean(review),
		wordsOf: Object.fromEntries((allSets ?? []).map(({ topic: { file }, words }) => [file, words])),
		recordOf,
		today: dayNumber()
	});

	const material = review ?
		{
			key: 'review',
			words: review.words,
			setOf: (word) => {
				const { topic, words } = review.setOf.get(word);

				return { title: topicTitle(topic, uiLang), words };
			},
			doneText: translations.reviewDone
		} :
		{ key: wordSet?.id, words: wordSet?.words, doneText: translations.topicDone };

	return (
		<TranslationContext.Provider value={translations}>
			<div class="app-holder">
				<TopBar
					title={review ? translations.reviewTitle : topicTitle(topic, uiLang)}
					group={review ? translations.allTopics : translations.groups[groupOf(topic)]}
					learnType={learnType}
					setLearnType={setLearnType}
					from={lang}
					to={to}
					swapLangs={swapLangs}
					openTopics={() => setPanel('topics')}
					openSettings={() => setPanel('settings')}
				/>
				{(review || ready) && (
					// The key starts a new round when the set or the language changes. Another mode goes on with the same round.
					<Round
						key={`${material.key} ${lang} ${progress.resets}`}
						mode={[FlipCards, TranslationQuiz][learnType]}
						words={material.words}
						setOf={material.setOf}
						doneText={material.doneText}
						nextTitle={next && topicTitle(next, uiLang)}
						onNextTopic={() => chooseTopic(next.file)}
						from={lang}
						to={to}
						recordOf={recordOf}
						saveRecord={(word, record) => progress.save(word, lang, record)}
					/>
				)}
			</div>
			{panel === 'topics' && (
				<TopicPicker
					topics={topics}
					topic={topic}
					reviewing={Boolean(review)}
					sets={allSets}
					uiLang={uiLang}
					recordOf={recordOf}
					onChoose={chooseTopic}
					onReview={startReview}
					onClose={closePanel}
				/>
			)}
			{panel === 'settings' && (
				<Settings
					pairLang={pairLang}
					setPairLang={choosePair}
					uiLang={uiLang}
					setUiLang={setUiLang}
					theme={theme}
					setTheme={setTheme}
					hasProgress={!progress.isEmpty}
					resetProgress={resetProgress}
					openLicenses={() => setPanel('licenses')}
					onClose={closePanel}
				/>
			)}
			{panel === 'licenses' && <Licenses onClose={() => setPanel('settings')} />}
		</TranslationContext.Provider>
	);
};

export default App;
