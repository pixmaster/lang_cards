import { useEffect, useState } from 'preact/hooks';

import { genders } from '@assets/settings.json';
import { useTranslations } from '@/i18n.js';
import { movePosition } from '@/learning.js';

import SmartFitText from '@components/SmartFitText';

import './style.css';

const FLIP_DELAY = 400;

const FlipCards = ({ words, from, to }) => {
	const [card, setCard] = useState({ position: 0, flipped: false });
	const [shown, setShown] = useState(card); // while the card turns over, it still shows the old side
	const translations = useTranslations();

	useEffect(() => {
		const timer = setTimeout(() => setShown(card), FLIP_DELAY);

		return () => clearTimeout(timer);
	}, [card]);

	const flipCard = () => setCard({ ...card, flipped: !card.flipped });

	const changeWord = (step) => {
		const next = { position: movePosition(card.position, step, words.length), flipped: false };

		setCard(next);
		setShown(next);
	};

	const lang = shown.flipped ? to : from;
	const { word, gender } = words[shown.position][lang];

	return (
		<div class="flipcards-holder">
			<SmartFitText onClick={flipCard} className={`flipcard ${card.flipped ? 'back' : 'front'}`} text={word}>
				{gender && <div class="gender">({genders[lang]?.[gender]})</div>}
			</SmartFitText>

			<div class="button-holder">
				<button onClick={() => changeWord(-1)} class="change-word-button">{translations.back}</button>
				<button onClick={() => changeWord(1)} class="change-word-button">{translations.next}</button>
			</div>
		</div>
	);
};

export default FlipCards;
