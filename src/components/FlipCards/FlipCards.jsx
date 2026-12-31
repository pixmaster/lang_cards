import { useState } from 'preact/hooks';

import { useTranslations } from '@/hooks/useTranslations.js';

import WordCard from '@components/WordCard';

import './style.css';

const FlipCards = ({ word, note, from, to, turn, step, onAnswerAndNext, children }) => {
	const [flippedTurn, setFlippedTurn] = useState(null);
	const translations = useTranslations();
	const flipped = flippedTurn === turn;

	return (
		<div class="learn flipcards">
			<div class="deck">
				{/* The key makes a new card for every word: a card that turned back would show the translation of the next word. */}
				<button type="button" key={turn} class={`flipcard ${flipped ? 'flipped' : ''} ${step < 0 ? 'from-left' : ''}`} onClick={() => setFlippedTurn(flipped ? null : turn)}>
					<WordCard item={word} lang={from} showLang className="front" hint={note ?? translations.flipHint} hidden={flipped} />
					<WordCard item={word} lang={to} showLang className="back" hidden={!flipped} />
				</button>
			</div>
			{flipped && (
				<div class="answers">
					<button type="button" class="answer" onClick={() => onAnswerAndNext(false)}>{translations.unknown}</button>
					<button type="button" class="answer known" onClick={() => onAnswerAndNext(true)}>{translations.known}</button>
				</div>
			)}
			{!flipped && children}
		</div>
	);
};

export default FlipCards;
