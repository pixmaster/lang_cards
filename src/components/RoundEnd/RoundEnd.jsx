import { fill } from '@/helpers.js';
import { useTranslations } from '@/i18n.js';

import './style.css';

/** The result of a round. It only informs: the button under it goes on with the next words. */
const RoundEnd = ({ result, progress, children }) => {
	const translations = useTranslations();
	const { fresh, due } = progress;

	return (
		<div class="learn">
			<div class="round-end">
				<h2>{result.total ? fill(translations.roundResult, result) : translations.roundEnd}</h2>
				<div class="progress-bar" aria-hidden="true"><span style={{ width: `${progress.done * 100}%` }} /></div>
				<p>{fill(translations.learned, progress)}</p>
				{due > 0 && <p>{fill(translations.due, progress)}</p>}
				{fresh > 0 && <p>{fill(translations.fresh, progress)}</p>}
				{!due && !fresh && <p>{translations.topicDone}</p>}
			</div>
			{children}
		</div>
	);
};

export default RoundEnd;
