import { useMemo, useState } from 'preact/hooks';

import { genders } from '@assets/settings.json';
import { useTranslations } from '@/i18n.js';
import { movePosition, pickVariants } from '@/learning.js';

import SmartFitText from '@components/SmartFitText';

import './style.css';

const TranslationQuiz = ({ words, from, to }) => {
	const [position, setPosition] = useState(0);
	const [selected, setSelected] = useState(null);
	const translations = useTranslations();

	const current = words[position];
	const variants = useMemo(() => pickVariants(words, current, { from, to }), [current, from, to]);
	const { word, gender } = current[from];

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
		<div class="translationquiz-holder">
			<SmartFitText className="card" text={word}>
				{gender && <div class="gender">({genders[from]?.[gender]})</div>}
			</SmartFitText>
			<div class="variants">
				{variants.map(variant => (
					<button key={variant[to].word} onClick={() => setSelected(variant)} class={`variant ${calcButtonClass(variant)}`}>
						{variant[to].word}
					</button>
				))}
			</div>
			<div class="button-holder">
				<button onClick={() => changeWord(-1)} class="change-word-button">{translations.back}</button>
				<button onClick={() => changeWord(1)} class="change-word-button">{translations.next}</button>
			</div>
		</div>
	);
};

export default TranslationQuiz;
