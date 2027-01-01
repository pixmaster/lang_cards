import { useSpeech } from '@/hooks/useSpeech.js';
import { useTranslations } from '@/hooks/useTranslations.js';
import { isSupported } from '@/lib/recognizer.js';
import { canBeHeard } from '@/lib/speech.js';

import Icon from '@components/Icon';

import './style.css';

const SPEECH_LANG = 'sk';
const KEYS = [' ', 'Enter'];

const Speak = ({ word, words, lang, turn, done, onKnown }) => {
	const translations = useTranslations();
	const disabled = !canBeHeard(word[lang].word);
	const { state, value, press, release } = useSpeech({
		text: word[lang].word,
		others: words.filter(other => other !== word).map(other => other[lang].word),
		turn,
		onKnown
	});
	const [before, after] = translations.speech[disabled ? 'tooShort' : state].split(/\{\w+\}/);
	const hold = {
		onPointerDown: (event) => {
			event.currentTarget.setPointerCapture(event.pointerId); // the finger may slide off the button
			press();
		},
		onLostPointerCapture: release, // after releasing, and also when a question about the microphone takes the pointer away
		onKeyDown: (event) => {
			if (KEYS.includes(event.key) && !event.repeat) {
				press();
			}
		},
		onKeyUp: release,
		onBlur: release,
		// Otherwise Android takes half a second of holding for the wish to select text, and takes the touch away.
		onTouchStart: event => event.preventDefault()
	};

	return (
		<div class={`speak ${done && state !== 'known' ? 'hidden' : ''}`}>
			{!done && (
				<button type="button" class={`speak-button ${state}`} disabled={disabled} aria-label={translations.speech.idle} {...hold}>
					<Icon name="microphone" />
				</button>
			)}
			<div class={`speak-text ${state}`} role="status">
				{before}
				{after !== undefined && <strong>{value}</strong>}
				{after}
			</div>
		</div>
	);
};

/**
 * Hold it and say the translation. A right one calls `onKnown`, a wrong one only shows what was heard. When the card is
 * `done`, the button is not needed any more. It is there only for Slovak and where the recognition works.
 */
const SpeakButton = props => (isSupported && props.lang === SPEECH_LANG ? <Speak {...props} /> : null);

export default SpeakButton;
