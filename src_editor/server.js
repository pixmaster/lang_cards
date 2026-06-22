// Editor backend for managing word JSON files. Exposes a small REST API that
// reads/writes src/assets/words/<pair>/*.json and keeps topics.json in sync.
// The Preact UI is served separately by the Vite dev server, which proxies
// /api requests here (see vite.config.js and dev.js).

import { createServer } from 'node:http';
import {
	readdir,
	readFile,
	writeFile,
	mkdir,
	rm,
	stat
} from 'node:fs/promises';
import path from 'node:path';

const PROJECT_ROOT = process.cwd();
const WORDS_ROOT = path.join(PROJECT_ROOT, 'src', 'assets', 'words');
const PORT = Number(process.env.EDITOR_API_PORT) || 4318;

const PAIR_RE = /^[a-z]{2,3}-[a-z]{2,3}$/;
const FILE_RE = /^[a-z0-9_]+\.json$/;

// --- helpers -----------------------------------------------------------------

const sendJSON = (res, status, payload) => {
	const body = JSON.stringify(payload);

	res.writeHead(status, {
		'Content-Type': 'application/json; charset=utf-8',
		'Cache-Control': 'no-store'
	});
	res.end(body);
};

const readBody = req =>
	new Promise((resolve, reject) => {
		const chunks = [];
		let size = 0;

		req.on('data', (chunk) => {
			size += chunk.length;
			if (size > 5 * 1024 * 1024) {
				reject(new Error('Payload too large'));
				req.destroy();

				return;
			}
			chunks.push(chunk);
		});
		req.on('end', () => {
			if (!chunks.length) {
				resolve(null);

				return;
			}
			try {
				resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
			} catch (error) {
				reject(error);
			}
		});
		req.on('error', reject);
	});

const isValidPair = pair => typeof pair === 'string' && PAIR_RE.test(pair);
const isValidFile = file =>
	typeof file === 'string' && FILE_RE.test(file) && file !== 'topics.json';

const pairDir = pair => path.join(WORDS_ROOT, pair);

const exists = async (target) => {
	try {
		await stat(target);

		return true;
	} catch {
		return false;
	}
};

// Rebuild topics.json from every *.json title in the folder (mirrors
// scripts/generate-topics.js so the catalog stays consistent).
const regenerateTopics = async (pair) => {
	const dir = pairDir(pair);
	const entries = await readdir(dir, { withFileTypes: true });
	const jsonFiles = entries
		.filter(entry => entry.isFile())
		.map(entry => entry.name)
		.filter(name => name.endsWith('.json') && name !== 'topics.json')
		.sort((a, b) => a.localeCompare(b));

	const topics = [];

	for (const fileName of jsonFiles) {
		const raw = await readFile(path.join(dir, fileName), 'utf8');
		const parsed = JSON.parse(raw);

		topics.push({
			title:
				parsed && typeof parsed.title === 'object' && parsed.title ?
					parsed.title :
					{},
			file: fileName
		});
	}

	await writeFile(
		path.join(dir, 'topics.json'),
		`${JSON.stringify(topics, null, 2)}\n`,
		'utf8'
	);

	return topics;
};

// --- API handlers ------------------------------------------------------------

const listPairs = async () => {
	if (!(await exists(WORDS_ROOT))) {
		return [];
	}
	const entries = await readdir(WORDS_ROOT, { withFileTypes: true });

	return entries
		.filter(entry => entry.isDirectory() && PAIR_RE.test(entry.name))
		.map(entry => entry.name)
		.sort((a, b) => a.localeCompare(b));
};

const listFiles = async (pair) => {
	const dir = pairDir(pair);

	if (!(await exists(dir))) {
		return null;
	}
	const entries = await readdir(dir, { withFileTypes: true });

	return entries
		.filter(entry => entry.isFile())
		.map(entry => entry.name)
		.filter(name => name.endsWith('.json') && name !== 'topics.json')
		.sort((a, b) => a.localeCompare(b));
};

const handleApi = async (req, res, url) => {
	const parts = url.pathname.split('/').filter(Boolean); // ['api', ...]
	const segments = parts.slice(1);

	// GET /api/pairs
	if (segments.length === 1 && segments[0] === 'pairs' && req.method === 'GET') {
		return sendJSON(res, 200, { pairs: await listPairs() });
	}

	// POST /api/pairs  { pair }
	if (segments.length === 1 && segments[0] === 'pairs' && req.method === 'POST') {
		const body = await readBody(req);
		const pair = body?.pair?.trim();

		if (!isValidPair(pair)) {
			return sendJSON(res, 400, {
				error: 'Invalid pair name. Use form like "ru-sk".'
			});
		}
		const dir = pairDir(pair);

		if (await exists(dir)) {
			return sendJSON(res, 409, { error: 'Pair already exists.' });
		}
		await mkdir(dir, { recursive: true });
		await writeFile(path.join(dir, 'topics.json'), '[]\n', 'utf8');

		return sendJSON(res, 201, { pair });
	}

	// Routes under /api/pairs/:pair/...
	if (segments[0] === 'pairs' && segments.length >= 3) {
		const pair = segments[1];

		if (!isValidPair(pair)) {
			return sendJSON(res, 400, { error: 'Invalid pair name.' });
		}
		if (!(await exists(pairDir(pair)))) {
			return sendJSON(res, 404, { error: 'Pair not found.' });
		}

		// /api/pairs/:pair/files
		if (segments[2] === 'files' && segments.length === 3) {
			if (req.method === 'GET') {
				return sendJSON(res, 200, { files: await listFiles(pair) });
			}
			// POST -> create new file { file, content }
			if (req.method === 'POST') {
				const body = await readBody(req);
				const file = body?.file?.trim();

				if (!isValidFile(file)) {
					return sendJSON(res, 400, {
						error: 'Invalid file name. Use snake_case like "animals.json".'
					});
				}
				const target = path.join(pairDir(pair), file);

				if (await exists(target)) {
					return sendJSON(res, 409, { error: 'File already exists.' });
				}
				const langs = pair.split('-');
				const content = body?.content ?? {
					type: 'single',
					langs,
					title: Object.fromEntries(langs.map(l => [l, ''])),
					words: []
				};

				await writeFile(
					target,
					`${JSON.stringify(content, null, 2)}\n`,
					'utf8'
				);
				await regenerateTopics(pair);

				return sendJSON(res, 201, { file, content });
			}
		}

		// /api/pairs/:pair/files/:file
		if (segments[2] === 'files' && segments.length === 4) {
			const file = decodeURIComponent(segments[3]);

			if (!isValidFile(file)) {
				return sendJSON(res, 400, { error: 'Invalid file name.' });
			}
			const target = path.join(pairDir(pair), file);

			if (req.method === 'GET') {
				if (!(await exists(target))) {
					return sendJSON(res, 404, { error: 'File not found.' });
				}
				const raw = await readFile(target, 'utf8');

				return sendJSON(res, 200, { file, content: JSON.parse(raw) });
			}

			if (req.method === 'PUT') {
				const body = await readBody(req);

				if (!body || typeof body.content !== 'object') {
					return sendJSON(res, 400, { error: 'Missing content.' });
				}
				await writeFile(
					target,
					`${JSON.stringify(body.content, null, 2)}\n`,
					'utf8'
				);
				await regenerateTopics(pair);

				return sendJSON(res, 200, { file, content: body.content });
			}

			if (req.method === 'DELETE') {
				if (!(await exists(target))) {
					return sendJSON(res, 404, { error: 'File not found.' });
				}
				await rm(target);
				await regenerateTopics(pair);

				return sendJSON(res, 200, { file, deleted: true });
			}
		}
	}

	return sendJSON(res, 404, { error: 'Unknown API route.' });
};

// --- server ------------------------------------------------------------------

const server = createServer(async (req, res) => {
	const url = new URL(req.url, `http://${req.headers.host}`);

	try {
		if (url.pathname.startsWith('/api/')) {
			await handleApi(req, res, url);

			return;
		}
		sendJSON(res, 404, { error: 'Not found. The UI is served by Vite.' });
	} catch (error) {
		sendJSON(res, 500, { error: error.message || 'Internal server error.' });
	}
});

server.listen(PORT, () => {
	console.log(`Words editor API on http://localhost:${PORT}`);
	console.log(`Editing words in: ${WORDS_ROOT}`);
});
