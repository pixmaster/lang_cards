import { useState } from 'preact/hooks';

import { useTranslations } from '@/i18n.js';
import { movePosition } from '@/learning.js';

import WordCard from '@components/WordCard';
import WordNav from '@components/WordNav';

import './style.css';

const FlipCards = ({ words, from, to }) => {
	const [{ position, flipped, step }, setCard] = useState({ position: 0, flipped: false, step: 0 });
	const translations = useTranslations();

	const flipCard = () => setCard({ position, flipped: !flipped, step });
	const changeWord = step => setCard({ position: movePosition(position, step, words.length), flipped: false, step });

	return (
		<div class="learn flipcards">
			<div class="deck">
				{/* The key makes a new card for every word: a card that turned back would show the translation of the next word. */}
				<button type="button" key={position} class={`flipcard ${flipped ? 'flipped' : ''} ${step < 0 ? 'from-left' : ''}`} onClick={flipCard}>
					<WordCard item={words[position]} lang={from} showLang className="front" hint={translations.flipHint} hidden={flipped} />
					<WordCard item={words[position]} lang={to} showLang className="back" hidden={!flipped} />
				</button>
			</div>
			<WordNav position={position} count={words.length} onChange={changeWord} />
		</div>
	);
};

export default FlipCards;
