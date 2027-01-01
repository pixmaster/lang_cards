// Recognition of Slovak speech in a thread of its own: tinyasr, compiled to WebAssembly. The files come from
// `npm run speech:get`. Gets { id, source, pcm, hint } and answers { id, text } or { id, error }; without `pcm` it only loads.
// While the files are downloaded, it sends { percent }.

const RATE = 16000;
const SILENCE = 0.4 * RATE; // around the speech: without it short words are often not heard at all
const MESSAGE = 512;
// How many versions of the text are followed at once. One is almost twice as fast, but a hint needs several to choose from.
const FAST = 1;
const THOROUGH = 4;

const SIZE = 34.7e6; // of the files together, for the percent
const CACHE_PREFIX = 'lang-cards-speech-'; // other sites of the author on github.io have the same storage
const CACHE = `${CACHE_PREFIX}c2e03f26`; // the commit in scripts/get-speech.js: change them together

let source = null; // { folder, download }, see recognizer.js
let loaded = 0;

const countBytes = () => new TransformStream({
	transform: (chunk, controller) => {
		const percentOf = bytes => Math.min(99, Math.floor(bytes / SIZE * 100));
		const before = percentOf(loaded);

		loaded += chunk.length;
		percentOf(loaded) > before && postMessage({ percent: percentOf(loaded) });
		controller.enqueue(chunk);
	}
});

const fetchFile = async (name) => {
	const response = await fetch(source.folder + name);

	// The dev server answers with the page when there is no such file.
	if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
		throw new Error(`No speech/${name}: run "npm run speech:get"`);
	}

	return response;
};
/** On the site the files stay in the browser: otherwise they would be downloaded again after every release. */
const getFile = async (name) => {
	const cache = source.download ? await globalThis.caches?.open(CACHE).catch(() => null) : null;
	const kept = await cache?.match(source.folder + name);

	if (kept || !source.download) {
		return kept ?? fetchFile(name);
	}

	const counted = new Response((await fetchFile(name)).body.pipeThrough(countBytes()));

	if (!cache) {
		return counted;
	}
	try {
		await cache.put(source.folder + name, counted);

		return await cache.match(source.folder + name) ?? fetchFile(name);
	} catch {
		return fetchFile(name); // there is no space for it
	}
};
const dropOldCaches = async () => {
	for (const name of await globalThis.caches?.keys() ?? []) {
		name.startsWith(CACHE_PREFIX) && name !== CACHE && caches.delete(name);
	}
};
const unzip = async (name) => {
	const { body } = await getFile(name);

	return new Uint8Array(await new Response(body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
};
/** The build with "relaxed SIMD" is faster, but not every browser has it. */
const fetchProgram = async () => {
	const relaxed = await (await getFile('tinyasr-relaxed.wasm')).arrayBuffer();

	return WebAssembly.validate(relaxed) ? relaxed : (await getFile('tinyasr.wasm')).arrayBuffer();
};

const load = async () => {
	loaded = 0;
	source.download && dropOldCaches().catch(() => {});

	const files = Promise.all([unzip('pl-cs-sk.tzf.gzip'), unzip('silero_vad.onnx.gzip')]);
	const { instance: { exports: tinyasr } } = await WebAssembly.instantiate(await fetchProgram(), { env: { now: () => performance.now() / 1000 } });

	// The memory may grow with every call, and then the old view of it is empty.
	const memory = () => new Uint8Array(tinyasr.memory.buffer);
	const read = (pointer) => {
		const bytes = memory();

		return new TextDecoder().decode(bytes.slice(pointer, bytes.indexOf(0, pointer)));
	};
	/** Gives `run` the pointers to copies of the arrays, which exist only until it returns. */
	const withCopies = (arrays, run) => {
		const copies = arrays.map((array) => {
			const pointer = tinyasr.tinyasr_alloc(array.byteLength);

			memory().set(new Uint8Array(array.buffer, array.byteOffset, array.byteLength), pointer);

			return pointer;
		});

		try {
			return run(...copies);
		} finally {
			copies.forEach((pointer, i) => tinyasr.tinyasr_dealloc(pointer, arrays[i].byteLength));
		}
	};
	const text = value => new TextEncoder().encode(`${value}\0`);
	const orThrow = (pointer, message) => {
		if (!pointer) {
			throw new Error(read(message));
		}

		return pointer;
	};

	// The files come as arguments: a variable here would keep their 42 MB for as long as the function below lives.
	const loadModels = ([model, vad]) => withCopies([model, vad, new Uint8Array(MESSAGE)], (model_, vad_, message) =>
		orThrow(tinyasr.tinyasr_load(model_, model.length, vad_, vad.length, message, MESSAGE), message));
	const models = loadModels(await files);

	return (pcm, hint) => {
		const sound = new Float32Array(pcm.length + 2 * SILENCE);

		sound.set(pcm, SILENCE);

		return withCopies([sound, text('sk'), text(hint), new Uint8Array(MESSAGE)], (sound_, lang, hint_, message) => {
			const recording = orThrow(tinyasr.tinyasr_file_new(models, lang, hint ? THOROUGH : FAST, message, MESSAGE), message);
			const words = [];

			hint && tinyasr.tinyasr_file_set_context(recording, hint_, 0, 0, 0);
			tinyasr.tinyasr_file_push(recording, sound_, sound.length);
			tinyasr.tinyasr_file_finish(recording);
			for (let piece = tinyasr.tinyasr_file_next(recording); piece; piece = tinyasr.tinyasr_file_next(recording)) {
				words.push(...JSON.parse(read(piece)));
			}
			tinyasr.tinyasr_file_free(recording);

			return words.reduce((line, word) => line + (word.join || !line ? '' : ' ') + word.text, '');
		});
	};
};

let loading = null;

addEventListener('message', async ({ data: { id, pcm, hint = '', ...data } }) => {
	source = data.source;
	try {
		loading ??= load();
		const transcribe = await loading;

		postMessage({ id, text: pcm ? transcribe(pcm, hint) : '' });
	} catch (error) {
		loading = null; // the next time tries again
		postMessage({ id, error: error.message });
	}
});
