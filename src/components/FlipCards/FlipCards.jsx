import { useState } from 'preact/hooks';

import { useTranslations } from '@/hooks/useTranslations.js';

import WordCard from '@components/WordCard';

import './style.css';

// A prototype: only with `npm start`. Imported this way, it does not get into the builds.
const SpeakButton = import.meta.env.DEV ? (await import('@components/SpeakButton')).default : null;
const SPEECH_LANG = 'sk';

const FlipCards = ({ word, words, note, from, to, turn, step, onAnswer, onAnswerAndNext, children }) => {
	const [flippedTurn, setFlippedTurn] = useState(null);
	const [saidTurn, setSaidTurn] = useState(null); // the card was answered aloud
	const translations = useTranslations();
	const flipped = flippedTurn === turn;
	const said = saidTurn === turn;

	return (
		<div class="learn flipcards">
			<div class="deck">
				{/* The key makes a new card for every word: a card that turned back would show the translation of the next word. */}
				<button type="button" key={turn} class={`flipcard ${flipped ? 'flipped' : ''} ${step < 0 ? 'from-left' : ''}`} onClick={() => setFlippedTurn(flipped ? null : turn)}>
					<WordCard item={word} lang={from} showLang className="front" hint={note ?? translations.flipHint} hidden={flipped} />
					<WordCard item={word} lang={to} showLang className="back" hidden={!flipped} />
				</button>
			</div>
			{SpeakButton && to === SPEECH_LANG && (
				<SpeakButton
					word={word}
					words={words}
					lang={to}
					turn={turn}
					flipped={flipped}
					onKnown={() => {
						onAnswer(true);
						setSaidTurn(turn);
						setFlippedTurn(turn);
					}}
				/>
			)}
			{flipped && !said && (
				<div class="answers">
					<button type="button" class="answer" onClick={() => onAnswerAndNext(false)}>{translations.unknown}</button>
					<button type="button" class="answer known" onClick={() => onAnswerAndNext(true)}>{translations.known}</button>
				</div>
			)}
			{(!flipped || said) && children}
		</div>
	);
};

export default FlipCards;
