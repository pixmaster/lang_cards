import { useMemo, useState } from 'preact/hooks';

import { movePosition, pickVariants } from '@/learning.js';

import Icon from '@components/Icon';
import WordCard from '@components/WordCard';
import WordNav from '@components/WordNav';

import './style.css';

const LONG_VARIANT = 16; // longer variants do not fit side by side

const TranslationQuiz = ({ words, from, to }) => {
	const [position, setPosition] = useState(0);
	const [selected, setSelected] = useState(null);

	const current = words[position];
	const variants = useMemo(() => pickVariants(words, current, { from, to }), [current, from, to]);
	const long = variants.some(variant => variant[to].word.length > LONG_VARIANT);

	const changeWord = (step) => {
		setPosition(movePosition(position, step, words.length));
		setSelected(null);
	};

	const calcButtonClass = (variant) => {
		if (variant !== selected) {
			return '';
		}

		return variant === current ? 'correct' : 'incorrect';
	};

	return (
		<div class="learn quiz">
			<div class="question">
				<WordCard item={current} lang={from} />
			</div>
			<div class={`variants ${long ? 'long' : ''}`}>
				{variants.map(variant => (
					<button type="button" key={variant[to].word} lang={to} onClick={() => setSelected(variant)} class={`variant ${calcButtonClass(variant)}`}>
						{variant[to].word}
						{variant === selected && <Icon name={variant === current ? 'check' : 'close'} />}
					</button>
				))}
			</div>
			<WordNav position={position} count={words.length} onChange={changeWord} />
		</div>
	);
};

export default TranslationQuiz;
