// The microphone. It stays open for a while after a recording: opening takes time, and the beginning of the next word
// would be lost.

import { App } from '@capacitor/app';

export const RATE = 16000; // what the recognizer needs
const KEEP_OPEN = 60000;
const TAIL = 250; // the button is often released before the word has ended
const LONGEST = 10000;
const QUIET = 0.0001;

let stream = null;
let closing = null;
let raw = true; // the model is trained on sound that the browser has not processed

const wait = ms => new Promise((resolve) => {
	setTimeout(resolve, ms);
});

export const closeMicrophone = () => {
	clearTimeout(closing);
	stream?.getTracks().forEach(track => track.stop());
	stream = null;
};

// An app that is not seen does not listen. In Android the page itself does not learn of it.
App.addListener('pause', closeMicrophone);

export const openMicrophone = async () => {
	clearTimeout(closing);
	if (stream?.getAudioTracks()[0].readyState !== 'live') {
		stream = await navigator.mediaDevices.getUserMedia({
			audio: { channelCount: 1, echoCancellation: !raw, noiseSuppression: !raw, autoGainControl: !raw }
		});
	}
	closing = setTimeout(closeMicrophone, KEEP_OPEN);
};

/** Records until `released` and returns the sound: mono, 16 kHz. `onStart` is called when it is time to speak. */
export const record = async (released, onStart) => {
	const recorder = new MediaRecorder(stream);
	const pieces = [];
	const event = name => new Promise((resolve) => {
		recorder.addEventListener(name, resolve, { once: true });
	});
	const [started, stopped] = [event('start'), event('stop')];

	recorder.addEventListener('dataavailable', ({ data }) => pieces.push(data));
	recorder.start();
	await started;
	onStart();
	await Promise.race([released, wait(LONGEST)]);
	await wait(TAIL);
	recorder.state !== 'inactive' && recorder.stop(); // it has stopped by itself when the microphone was closed
	await stopped;

	// The context has the rate of the recognizer, so decoding converts the sound to it.
	const sound = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await new Blob(pieces).arrayBuffer());
	const pcm = sound.getChannelData(0);

	// Some microphones give only silence without the processing of the browser.
	if (raw && pcm.every(value => Math.abs(value) < QUIET)) {
		raw = false;
		closeMicrophone();
	}

	return pcm;
};
