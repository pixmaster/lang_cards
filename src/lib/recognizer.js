// The page's side of recognizer.worker.js.

const waiting = new Map();
let worker = null;
let lastId = 0;

const ask = request => new Promise((resolve, reject) => {
	if (!worker) {
		worker = new Worker(new URL('./recognizer.worker.js', import.meta.url), { type: 'module' });
		worker.addEventListener('message', ({ data: { id, text, error } }) => {
			error ? waiting.get(id).reject(new Error(error)) : waiting.get(id).resolve(text);
			waiting.delete(id);
		});
	}
	lastId++;
	waiting.set(lastId, { resolve, reject });
	worker.postMessage({ id: lastId, ...request });
});

/** Loads the model, if it has not been loaded yet. */
export const prepareRecognizer = () => ask({});

/** The text of a recording: mono, 16 kHz. `hint` is what is probably said: the recognizer leans towards it. */
export const transcribe = (pcm, hint) => ask({ pcm, hint });
