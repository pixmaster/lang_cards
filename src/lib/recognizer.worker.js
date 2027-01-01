// Recognition of Slovak speech in a thread of its own: tinyasr, compiled to WebAssembly. The files come from
// `npm run speech:get`. Gets { id, pcm, hint } and answers { id, text } or { id, error }; without `pcm` it only loads.

const RATE = 16000;
const SILENCE = 0.4 * RATE; // around the speech: without it short words are often not heard at all
const MESSAGE = 512;

const fetchFile = async (name) => {
	const response = await fetch(`/speech/${name}`);

	// The dev server answers with the page when there is no such file.
	if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
		throw new Error(`No speech/${name}: run "npm run speech:get"`);
	}

	return response;
};
/** Some servers, the one of Vite too, tell the browser to unzip the file itself. */
const unzip = async (name) => {
	const file = await (await fetchFile(name)).blob();
	const [first, second] = new Uint8Array(await file.slice(0, 2).arrayBuffer());
	const isZipped = first === 0x1f && second === 0x8b;

	return new Uint8Array(await new Response(isZipped ? file.stream().pipeThrough(new DecompressionStream('gzip')) : file).arrayBuffer());
};

const load = async () => {
	const [program, model, vad] = await Promise.all([
		fetchFile('tinyasr.wasm').then(response => response.arrayBuffer()),
		unzip('pl-cs-sk.tzf.gz'),
		unzip('silero_vad.onnx.gz')
	]);
	const { instance: { exports: tinyasr } } = await WebAssembly.instantiate(program, { env: { now: () => performance.now() / 1000 } });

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

	const models = withCopies([model, vad, new Uint8Array(MESSAGE)], (model_, vad_, message) =>
		orThrow(tinyasr.tinyasr_load(model_, model.length, vad_, vad.length, message, MESSAGE), message));

	return (pcm, hint) => {
		const sound = new Float32Array(pcm.length + 2 * SILENCE);

		sound.set(pcm, SILENCE);

		return withCopies([sound, text('sk'), text(hint), new Uint8Array(MESSAGE)], (sound_, lang, hint_, message) => {
			const recording = orThrow(tinyasr.tinyasr_file_new(models, lang, 0, message, MESSAGE), message);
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

addEventListener('message', async ({ data: { id, pcm, hint = '' } }) => {
	try {
		loading ??= load();
		const transcribe = await loading;

		postMessage({ id, text: pcm ? transcribe(pcm, hint) : '' });
	} catch (error) {
		loading = null; // the next time tries again
		postMessage({ id, error: error.message });
	}
});
