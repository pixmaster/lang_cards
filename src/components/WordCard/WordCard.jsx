import { useTranslations } from '@/hooks/useTranslations.js';

import SmartFitText from '@components/SmartFitText';

import './style.css';

/** One side of a card: a word, its gender and, if `showLang`, its language. */
const WordCard = ({ item, lang, className = '', showLang, hint, hidden }) => {
	const { word, gender } = item[lang];
	const translations = useTranslations();

	return (
		<div class={`wordcard ${className}`} aria-hidden={hidden}>
			{(gender || showLang) && (
				<div class="wordcard-head">
					{gender && <span class={`gender gender-${gender}`}>{translations.genders[gender]}</span>}
					{showLang && <span class="wordcard-lang">{lang}</span>}
				</div>
			)}
			<SmartFitText text={word} lang={lang} />
			{hint && <div class="wordcard-foot">{hint}</div>}
		</div>
	);
};

export default WordCard;
