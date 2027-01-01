import { useMemo, useState } from 'preact/hooks';

import { pickVariants } from '@/lib/learning.js';

import Icon from '@components/Icon';
import SpeakButton from '@components/SpeakButton';
import WordCard from '@components/WordCard';

import './style.css';

const LONG_VARIANT = 16; // longer variants do not fit side by side

const TranslationQuiz = ({ word, words, from, to, turn, answered, onAnswer, children }) => {
	const [choice, setChoice] = useState({});

	const selected = choice.turn === turn ? choice.variant : null;
	const variants = useMemo(() => pickVariants(words, word, { from, to }), [turn, words, word, from, to]);
	const long = variants.some(variant => variant[to].word.length > LONG_VARIANT);

	const choose = (variant) => {
		setChoice({ turn, variant });
		!answered && onAnswer(variant === word); // only the first choice counts
	};

	const calcButtonClass = (variant) => {
		if (variant !== selected) {
			return '';
		}

		return variant === word ? 'correct' : 'incorrect';
	};

	return (
		<div class="learn quiz">
			<div class="question">
				<WordCard item={word} lang={from} />
			</div>
			<div class={`variants ${long ? 'long' : ''}`}>
				{variants.map(variant => (
					<button type="button" key={variant[to].word} lang={to} onClick={() => choose(variant)} class={`variant ${calcButtonClass(variant)}`}>
						{variant[to].word}
						{variant === selected && <Icon name={variant === word ? 'check' : 'close'} />}
					</button>
				))}
			</div>
			<SpeakButton word={word} words={words} lang={to} turn={turn} done={selected === word} onKnown={() => choose(word)} />
			{children}
		</div>
	);
};

export default TranslationQuiz;
