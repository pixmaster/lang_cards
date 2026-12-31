import { useTranslations } from '@/hooks/useTranslations.js';

import Icon from '@components/Icon';

import './style.css';

const WordNav = ({ position, count, nextLabel, onChange }) => {
	const translations = useTranslations();

	return (
		<div class="wordnav">
			<button type="button" class="change-word-button back" disabled={position === 0} onClick={() => onChange(-1)} aria-label={translations.back}>
				<Icon name="arrowLeft" />
			</button>
			<span class="wordnav-position">{position < count && `${position + 1} / ${count}`}</span>
			<button type="button" class="change-word-button next" onClick={() => onChange(1)}>
				{nextLabel}
				<Icon name="arrowRight" />
			</button>
		</div>
	);
};

export default WordNav;
