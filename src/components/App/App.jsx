import { useEffect, useState } from 'preact/hooks';

import { themes, langs, pairLangs } from '@assets/settings.json';

import { getJSON, shuffle } from '@/helpers.js';

import './style.css';

import Menu from '@components/Menu';
import FlipCards from '@components/FlipCards';
import TranslationQuiz from '@components/TranslationQuiz';

const App = () => {
	const themeState = useState(localStorage.getItem('app-theme') || themes[0]);
	const langState = useState(localStorage.getItem('app-lang') || langs[0]);
	const pairLangState = useState(localStorage.getItem('app-lang-pair') || pairLangs[0]);
	const learnTypeState = useState(JSON.parse(localStorage.getItem('app-learn-type')) || 0);
	const topicState = useState(JSON.parse(localStorage.getItem('app-topic')) || 0);

	const [libData, setLibData] = useState(null);
	const [wordIndexes, setWordIndexes] = useState([]);
	const [topics, setTopics] = useState([]);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		document.body.classList.add(`theme-${themeState[0]}`);
	}, [themeState[0]]);

	useEffect(() => {
		const fetchData = async () => {
			const libData = await getJSON({ pairLang: pairLangState[0], file: topics[topicState[0]].file });
			const wordIndexes = libData.words.map((_, index) => index);

			setWordIndexes(shuffle(wordIndexes));
			setLibData(libData);
			setLoading(false);
		};

		setLoading(true);

		topics.length && fetchData();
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
		<div class="app-holder">
			<Menu {...menuProps} />
			{!loading && libData && learnTypeState[0] === 0 && <FlipCards {...cardProps} />}
			{!loading && libData && learnTypeState[0] === 1 && <TranslationQuiz {...cardProps} />}
		</div>
	);
};

export default App;
