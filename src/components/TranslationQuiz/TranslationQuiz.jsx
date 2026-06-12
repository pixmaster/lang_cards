import { useEffect, useState } from 'preact/hooks';

import { generateVariants } from '@/helpers';
import { useTranslations } from '@/i18n.js';

import { genders } from '@assets/settings.json';

import SmartFitText from '@components/SmartFitText';

import './style.css';

const TranslationQuiz = ({ langs, words, wordIndexes, lang }) => {
	const [wordIndex, setWordIndex] = useState(0);
	const [wordItem, setWordItem] = useState({});
	const [variantIndexes, setVariantIndexes] = useState([]);
	const [selectedIndex, setSelectedIndex] = useState(null);
	const translations = useTranslations();

	useEffect(() => {
		setWordIndex(0);
		updateWordItem(0);
	}, [words, lang]);

	const updateWordItem = (wordIndex) => {
		setVariantIndexes(generateVariants(4, wordIndexes.length, wordIndex));
		setWordItem(words[wordIndexes[wordIndex]][lang]);
		setWordIndex(wordIndex);
		setSelectedIndex(null);
	};

	const changeWord = (e) => {
		const newIndex = parseInt(e.target.dataset.index, 10);

		updateWordItem((newIndex + words.length) % words.length);
	};

	const selectWord = (e) => {
		setSelectedIndex(parseInt(e.target.dataset.index, 10));
	};

	const calcButtonClass = (variantIndex) => {
		if (selectedIndex === null || selectedIndex !== variantIndex) {
			return '';
		}
		if (variantIndex === wordIndex) {
			return 'correct';
		}

		return 'incorrect';
	};

	return (
		<div class="translationquiz-holder">
			<SmartFitText className="card" text={wordItem.word}>
				{wordItem.gender && <div class="gender">({genders[lang][wordItem.gender]})</div>}
			</SmartFitText>
			<div class="variants">
				{variantIndexes.map(variantIndex => (
					<button
						key={variantIndex}
						onClick={selectWord}
						data-index={variantIndex}
						class={`variant ${calcButtonClass(variantIndex)}`}>
						{words[wordIndexes[variantIndex]][langs[1 - langs.indexOf(lang)]].word}
					</button>
				))}
			</div>
			<div class="button-holder">
				<button onClick={changeWord} data-index={wordIndex-1} class="change-word-button">{translations.back}</button>
				<button onClick={changeWord} data-index={wordIndex+1} class="change-word-button">{translations.next}</button>
			</div>
		</div>
	);
};

export default TranslationQuiz;
