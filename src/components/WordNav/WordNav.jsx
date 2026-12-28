import { useTranslations } from '@/i18n.js';

import Icon from '@components/Icon';

import './style.css';

const WordNav = ({ position, count, onChange }) => {
	const translations = useTranslations();

	return (
		<div class="wordnav">
			<button type="button" class="change-word-button back" onClick={() => onChange(-1)} aria-label={translations.back}>
				<Icon name="arrowLeft" />
			</button>
			<span class="wordnav-position">{position + 1} / {count}</span>
			<button type="button" class="change-word-button next" onClick={() => onChange(1)}>
				{translations.next}
				<Icon name="arrowRight" />
			</button>
		</div>
	);
};

export default WordNav;
