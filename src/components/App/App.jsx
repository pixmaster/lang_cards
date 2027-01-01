import { useEffect, useMemo, useState } from 'preact/hooks';

import { themes, langs, scopes } from '@assets/settings.json';

import { useAllSets } from '@/hooks/useAllSets.js';
import { useChoices } from '@/hooks/useChoices.js';
import { useSaved } from '@/hooks/useSaved.js';
import { useTheme } from '@/hooks/useTheme.js';
import { TranslationContext } from '@/hooks/useTranslations.js';
import { useUpdate } from '@/hooks/useUpdate.js';
import { blockOf, getJSON, getTranslations, groupOf, oneOf, resolveLang, sortTopics, topicTitle } from '@/lib/helpers.js';
import { shuffle, translationLang } from '@/lib/learning.js';
import { dayNumber, nextTopic, startedWords } from '@/lib/progress.js';

import './style.css';

import FlipCards from '@components/FlipCards';
import Licenses from '@components/Licenses';
import Round from '@components/Round';
import Settings from '@components/Settings';
import TopBar from '@components/TopBar';
import TopicPicker from '@components/TopicPicker';
import TranslationQuiz from '@components/TranslationQuiz';

const App = () => {
	const [theme, setTheme] = useSaved('app-theme', oneOf(themes));
	const [scope, setScope] = useSaved('app-scope', oneOf(scopes)); // by topics or all words
	const choices = { topics: useChoices('app'), all: useChoices('app-all') };
	const { pairLang, setPairLang, lang, setLang, learnType, setLearnType, reviewing, setReviewing, progress } = choices[scope];
	const [uiLang, setUiLang] = useSaved('app-ui-lang', saved => (langs.includes(saved) ? saved : resolveLang(navigator.language.slice(0, 2), pairLang)));
	const [savedTopic, setTopic] = useSaved('app-topic', saved => saved); // the file of the set

	const [panel, setPanel] = useState(null);
	const [wordSet, setWordSet] = useState(null);
	const [topicsData, setTopicsData] = useState({ pairLang: null, topics: [] });
	const [translations, setTranslations] = useState(null);

	const { topics } = topicsData;
	const everything = scope === 'all';
	const topic = topics.find(item => item.file === savedTopic) ?? topics[0]; // the saved one may not exist in this pair
	const file = topicsData.pairLang === pairLang ? topic?.file : undefined; // the old topics stay until the new ones load
	const recordOf = word => progress.recordOf(word, lang);
	const allSets = useAllSets(pairLang, topics, topicsData.pairLang === pairLang && (everything || !progress.isEmpty));

	// Words of several topics: all of them, or those to review. Does not depend on the answers: they must not change the
	// list while it is learned.
	const mixed = useMemo(() => (everything || reviewing) && allSets && {
		words: shuffle(everything ? allSets.flatMap(({ words }) => words) : startedWords(allSets, recordOf)),
		setOf: new Map(allSets.flatMap(set => set.words.map(word => [word, set])))
	}, [everything, reviewing, allSets, lang]);
	const review = !everything && mixed;

	const update = useUpdate();

	useTheme(theme);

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
	const chooseScope = (next) => {
		// The first time all words start with what is chosen in the topics. After that the two do not know of each other.
		if (next === 'all' && !localStorage.getItem('app-all-lang-pair')) {
			choices.all.setPairLang(pairLang);
			choices.all.setLang(lang);
			choices.all.setLearnType(learnType);
		}
		setScope(next);
	};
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

	const next = everything ? null : nextTopic(sortTopics(topics, uiLang), topic.file, {
		reviewing: Boolean(review),
		wordsOf: Object.fromEntries((allSets ?? []).map(({ topic: { file }, words }) => [file, words])),
		recordOf,
		today: dayNumber()
	});

	const material = mixed ?
		{
			key: everything ? `all ${pairLang}` : 'review',
			words: mixed.words,
			setOf: (word) => {
				const { topic, words } = mixed.setOf.get(word);

				return { title: topicTitle(topic, uiLang), words };
			},
			blockOf: everything ? word => blockOf(mixed.setOf.get(word).topic) : undefined,
			doneText: everything ? translations.allWordsDone : translations.reviewDone
		} :
		{ key: wordSet?.id, words: wordSet?.words, doneText: translations.topicDone };

	let heading = { title: topicTitle(topic, uiLang), group: translations.groups[groupOf(topic)] };

	if (everything || review) {
		heading = { title: everything ? translations.scopes.all : translations.reviewTitle, group: translations.allTopics };
	}

	return (
		<TranslationContext.Provider value={translations}>
			<div class="app-holder">
				<TopBar
					title={heading.title}
					group={heading.group}
					learnType={learnType}
					setLearnType={setLearnType}
					from={lang}
					to={to}
					swapLangs={swapLangs}
					openTopics={() => setPanel('topics')}
					openSettings={() => setPanel('settings')}
					newVersion={update?.release?.version}
				/>
				{(mixed || (ready && !everything)) && (
					// The key starts a new round when the set or the language changes. Another mode goes on with the same round.
					<Round
						key={`${material.key} ${lang} ${progress.resets}`}
						mode={[FlipCards, TranslationQuiz][learnType]}
						words={material.words}
						setOf={material.setOf}
						blockOf={material.blockOf}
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
					scope={scope}
					setScope={chooseScope}
					pairLang={topicsData.pairLang}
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
					scope={scope}
					pairLang={pairLang}
					setPairLang={choosePair}
					uiLang={uiLang}
					setUiLang={setUiLang}
					theme={theme}
					setTheme={setTheme}
					update={update}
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
