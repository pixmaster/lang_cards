import { useState } from 'preact/hooks';

import { useTranslations } from '@/hooks/useTranslations.js';
import { answerCard, dayNumber, nextRound, roundResult, startRound, topicProgress } from '@/lib/progress.js';

import RoundEnd from '@components/RoundEnd';
import WordNav from '@components/WordNav';

/**
 * Goes through the words in rounds and remembers the answers. `Mode` shows one card and asks. If the words are from
 * several topics, `setOf` gives the topic of a word: its name, and its words for the variants. `blockOf` keeps
 * words and phrases in different rounds.
 */
const Round = ({ mode: Mode, words, setOf, blockOf, doneText, nextTitle, onNextTopic, from, to, recordOf, saveRecord }) => {
	const [round, setRound] = useState(() => startRound(words, recordOf, dayNumber(), blockOf));
	// A number of its own for every card shown, even if it is the same word again, and the direction it comes from.
	const [{ turn, step }, setTurn] = useState({ turn: 0, step: 0 });
	const translations = useTranslations();

	const { cards, position } = round;
	const card = cards[position];

	const show = (next, step) => {
		setRound(next);
		setTurn({ turn: turn + 1, step });
	};
	const answer = (known) => {
		const answered = answerCard(round, recordOf, known, dayNumber());

		saveRecord(card.word, answered.record);

		return answered.round;
	};
	const move = (step) => {
		card || step < 0 ? show({ ...round, position: position + step }, step) : show(nextRound(round, recordOf, dayNumber()), step);
	};

	const nav = <WordNav position={position} count={cards.length} nextLabel={card ? translations.next : translations.more} onChange={move} />;

	if (!card) {
		return (
			<RoundEnd
				result={roundResult(round)}
				progress={topicProgress(words, recordOf, dayNumber())}
				doneText={doneText}
				nextTitle={nextTitle}
				onNextTopic={onNextTopic}
			>
				{nav}
			</RoundEnd>
		);
	}

	const set = setOf?.(card.word);

	return (
		<Mode
			word={card.word}
			words={set?.words ?? words}
			note={set?.title}
			from={from}
			to={to}
			turn={turn}
			step={step}
			answered={'known' in card}
			onAnswer={known => setRound(answer(known))}
			onAnswerAndNext={(known) => {
				const answered = answer(known);

				show({ ...answered, position: position + 1 }, 1);
			}}
		>
			{nav}
		</Mode>
	);
};

export default Round;
