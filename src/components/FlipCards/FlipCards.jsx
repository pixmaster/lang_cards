import { useEffect, useState } from 'preact/hooks';

import { genders } from '@assets/settings.json';
import { useTranslations } from '@/i18n.js';

import SmartFitText from '@components/SmartFitText';

import './style.css';

const FlipCards = ({ langs, words, wordIndexes, lang }) => {
	const [wordIndex, setWordIndex] = useState(0);
	const [langIndex, setLangIndex] = useState(langs.indexOf(lang));
	const [wordItem, setWordItem] = useState({});

	useEffect(() => {
		setWordIndex(0);
		setLangIndex(langs.indexOf(lang));
		setWordItem(words[wordIndexes[0]][langs[langs.indexOf(lang)]]);
	}, [words, lang]);

	useEffect(() => {
		const timer = setTimeout(() => {
			setWordItem(words[wordIndexes[wordIndex]][langs[langIndex]]);
		}, 400);

		return () => clearTimeout(timer);
	}, [langIndex, wordIndex]);

	useEffect(() => {
		setWordItem(words[wordIndexes[wordIndex]][langs[langIndex]]);
	}, [wordIndex]);

	const transaltions = useTranslations();

	const flipCard = () => {
		setLangIndex(currentIndex => (currentIndex === 0 ? 1 : 0));
	};

	const changeWord = (e) => {
		const newIndex = parseInt(e.target.dataset.index, 10);

		setLangIndex(langs.indexOf(lang));
		setWordIndex((newIndex + words.length) % words.length);
	};

	return (
		<div class="flipcards-holder">
			<SmartFitText onClick={flipCard} className={`flipcard lang${ langIndex + 1}`} text={wordItem.word}>
				{wordItem.gender && <div class="gender">({genders[langs[langIndex]][wordItem.gender]})</div>}
			</SmartFitText>

			<div class="button-holder">
				<button onClick={changeWord} data-index={wordIndex-1} class="change-word-button">{transaltions.back}</button>
				<button onClick={changeWord} data-index={wordIndex+1} class="change-word-button">{transaltions.next}</button>
			</div>
		</div>
	);
};

export default FlipCards;
