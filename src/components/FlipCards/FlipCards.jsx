import { useEffect, useState } from 'preact/hooks';

import { genders } from '@assets/settings.json';

import SmartFitText from '@components/SmartFitText';

import './style.css';

const FlipCards = ({ langs, words, wordIndexes }) => {
	const [wordIndex, setWordIndex] = useState(0);
	const [langIndex, setLangIndex] = useState(0);
	const [wordItem, setWordItem] = useState({});

	useEffect(() => {
		setWordIndex(0);
		setLangIndex(0);
		setWordItem(words[wordIndexes[0]][langs[0]]);
	}, [words]);

	useEffect(() => {
		setTimeout(() => {
			setWordItem(words[wordIndexes[wordIndex]][langs[langIndex]]);
		}, 400);
	}, [langIndex]);

	useEffect(() => {
		setWordItem(words[wordIndexes[wordIndex]][langs[langIndex]]);
	}, [wordIndex]);

	const flipCard = () => {
		setLangIndex(currentIndex => (currentIndex === 0 ? 1 : 0));
	};

	const changeWord = (e) => {
		const newIndex = parseInt(e.target.dataset.index, 10);

		setLangIndex(0);
		setWordIndex((newIndex + words.length) % words.length);
	};

	return (
		<div class="flipcards-holder">
			<SmartFitText onClick={flipCard} className={`flipcard lang${ langIndex + 1}`} text={wordItem.word}>
				{wordItem.gender && <div class="gender">({genders[langs[langIndex]][wordItem.gender]})</div>}
			</SmartFitText>

			<div class="button-holder">
				<button onClick={changeWord} data-index={wordIndex-1} class="change-word-button">Назад</button>
				<button onClick={changeWord} data-index={wordIndex+1} class="change-word-button">Дальше</button>
			</div>
		</div>
	);
};

export default FlipCards;
