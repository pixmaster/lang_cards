// The page's side of recognizer.worker.js.

import { Capacitor } from '@capacitor/core';

// The smallest module with SIMD, which tinyasr needs: an old browser does not know it.
const SIMD = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);

export const isSupported = 'DecompressionStream' in globalThis && WebAssembly.validate(SIMD);

const source = {
	folder: new URL('speech/', document.baseURI).href, // the site is in a subfolder, and the worker in a folder of its own
	download: Capacitor.getPlatform() === 'web' // the apps have the files inside
};
const waiting = new Map();
let worker = null;
let lastId = 0;
let onProgress = null;

const start = () => {
	worker = new Worker(new URL('./recognizer.worker.js', import.meta.url), { type: 'module' });
	worker.addEventListener('message', ({ data: { id, text, error, percent } }) => {
		if (percent !== undefined) {
			return onProgress?.(percent);
		}
		error ? waiting.get(id).reject(new Error(error)) : waiting.get(id).resolve(text);
		waiting.delete(id);
	});
	// After a release the site has no worker for a page that was opened before it.
	worker.addEventListener('error', () => {
		worker.terminate();
		worker = null;
		waiting.forEach(({ reject }) => reject(new Error('The recognizer did not start')));
		waiting.clear();
	});
};

const ask = request => new Promise((resolve, reject) => {
	worker ?? start();
	lastId++;
	waiting.set(lastId, { resolve, reject });
	worker.postMessage({ id: lastId, source, ...request });
});

/** Loads the model, if it has not been loaded yet. While it is downloaded, `progress` gets the percent. */
export const prepareRecognizer = (progress) => {
	onProgress = progress;

	return ask({});
};

/** The text of a recording: mono, 16 kHz. `hint` is what is probably said: the recognizer leans towards it. */
export const transcribe = (pcm, hint) => ask({ pcm, hint });
