import { useEffect, useRef, useState } from 'preact/hooks';

import { prepareRecognizer, transcribe } from '@/lib/recognizer.js';
import { RATE, closeMicrophone, openMicrophone, record } from '@/lib/recorder.js';
import { isSaid } from '@/lib/speech.js';

const LATE = 400; // after such a wait for the microphone and the model the word has already been said
const SHORTEST = 0.55; // seconds, with the tail that the recorder adds; less is a tap instead of holding the button
const LOG = 'app-speech-log';

/** To see how well the recognition works: copy(localStorage['app-speech-log']) in the console. */
const log = attempt => localStorage.setItem(LOG, JSON.stringify([...JSON.parse(localStorage.getItem(LOG)) ?? [], attempt]));

/**
 * Checks a word said while the button is held. `others` are the texts of the other cards: when one of them is heard, it is
 * a wrong answer. `turn` is the number of the card: what was heard for another card is forgotten. The states are idle,
 * loading, ready, listening, thinking, hold (held for too short a time), silent, known, unknown, noMicrophone and failed.
 */
export const useSpeech = ({ text, others, turn, onKnown }) => {
	const [shown, setShown] = useState({ turn, state: 'idle' });
	const currentTurn = useRef(turn);
	const busy = useRef(false);
	const letGo = useRef(() => {});

	currentTurn.current = turn;

	useEffect(() => () => {
		currentTurn.current = null;
		closeMicrophone();
	}, []);

	const show = (state, heard, ms) => setShown({ turn, state, heard, ms });

	/** First without a hint: this is what was really heard. The hint helps with short words, which are often misheard. */
	const check = async (pcm) => {
		const heard = await transcribe(pcm);

		if (isSaid(heard, text)) {
			return { heard, known: true };
		}
		if (others.some(other => isSaid(heard, other))) {
			return { heard, known: false };
		}

		const hinted = await transcribe(pcm, text);

		return { heard, hinted, known: isSaid(hinted, text) };
	};

	const listen = async (released) => {
		const pressed = performance.now();

		show('loading');
		try {
			await openMicrophone();
		} catch {
			return show('noMicrophone');
		}
		await prepareRecognizer();
		if (performance.now() - pressed > LATE) {
			return show('ready');
		}

		const pcm = await record(released, () => show('listening'));
		const seconds = Math.round(pcm.length / RATE * 100) / 100;

		if (seconds < SHORTEST) {
			return show('hold');
		}
		show('thinking');

		const asked = performance.now();
		const { heard, hinted, known } = await check(pcm);

		const ms = Math.round(performance.now() - asked);

		log({ text, heard, hinted, known, seconds, ms });
		if (currentTurn.current !== turn) {
			return;
		}
		if (known) {
			show('known', text, ms);
			onKnown();
		} else {
			show(heard ? 'unknown' : 'silent', heard, ms);
		}
	};

	const press = async () => {
		if (busy.current) {
			return;
		}
		busy.current = true;
		try {
			await listen(new Promise((resolve) => {
				letGo.current = resolve;
			}));
		} catch (error) {
			console.error(error); // eslint-disable-line no-console
			show('failed');
		} finally {
			busy.current = false;
		}
	};

	return { ...(shown.turn === turn ? shown : { state: 'idle' }), press, release: () => letGo.current() };
};
