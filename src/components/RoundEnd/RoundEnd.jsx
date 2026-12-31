import { useTranslations } from '@/hooks/useTranslations.js';
import { fill } from '@/lib/helpers.js';

import Icon from '@components/Icon';

import './style.css';

/** The result of a round. It only informs: the buttons under it go on with the next topic or with more words of this one. */
const RoundEnd = ({ result, progress, doneText, nextTitle, onNextTopic, children }) => {
	const translations = useTranslations();
	const { fresh, due } = progress;

	return (
		<div class="learn ended">
			<div class="round-end">
				<h2>{result.total ? fill(translations.roundResult, result) : translations.roundEnd}</h2>
				<div class="progress-bar" aria-hidden="true"><span style={{ width: `${progress.done * 100}%` }} /></div>
				<p>{fill(translations.learned, progress)}</p>
				{due > 0 && <p>{fill(translations.due, progress)}</p>}
				{fresh > 0 && <p>{fill(translations.fresh, progress)}</p>}
				{!due && !fresh && <p>{doneText}</p>}
			</div>
			{nextTitle && (
				<button type="button" class="next-topic" onClick={onNextTopic}>
					<span class="next-topic-text">
						<span class="next-topic-label">{translations.nextTopic}</span>
						<span class="next-topic-title">{nextTitle}</span>
					</span>
					<Icon name="arrowRight" />
				</button>
			)}
			{children}
		</div>
	);
};

export default RoundEnd;
