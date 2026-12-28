// Checks the app in Edge or Chrome without a window: cards, the quiz, changing the pair, a saved state that does not
// fit, fast clicks. Takes about 5 seconds.
//   node thinking_data/scripts/check-app.mjs
// Builds the app into a temporary folder: dist/ is not touched. The browser gets a temporary profile.
// DIST=folder checks another build, to compare with. BROWSER=path sets the browser.
/* eslint-disable no-console */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { build, preview } from 'vite';

const root = path.join(import.meta.dirname, '../..');
const browserPath = [
	process.env.BROWSER,
	'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
	'C:/Program Files/Google/Chrome/Application/chrome.exe',
	'/usr/bin/google-chrome',
	'/usr/bin/chromium'
].find(file => file && existsSync(file));
const readSet = file => JSON.parse(readFileSync(path.join(root, 'src/assets/words', file), 'utf8')).words;
const animals = readSet('ru-sk/animals.json');
const general = readSet('ru-en/general.json');
const translate = (words, from, to, word) => words.find(item => item[from].word === word)?.[to].word;

let failed = 0;

const check = (name, ok, details) => {
	failed += ok ? 0 : 1;
	console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `: ${JSON.stringify(details)}`}`);
};

const waitFor = async (what, probe) => {
	const end = Date.now() + 10000;

	while (Date.now() < end) {
		const value = await probe();

		if (value) {
			return value;
		}
		await sleep(30);
	}
	throw new Error(`Waited too long for ${what}`);
};

const connect = async (url) => {
	const socket = new WebSocket(url);
	const waiting = new Map();
	const listeners = [];
	let lastId = 0;

	await new Promise((resolve, reject) => {
		socket.onopen = resolve;
		socket.onerror = () => reject(new Error('No connection to the browser'));
	});
	socket.onmessage = ({ data }) => {
		const message = JSON.parse(data);

		if (!message.id) {
			return listeners.forEach(listener => listener(message));
		}
		const { resolve, reject } = waiting.get(message.id);

		waiting.delete(message.id);
		message.error ? reject(new Error(message.error.message)) : resolve(message.result);
	};

	return {
		listen: listener => listeners.push(listener),
		send: (method, params = {}, sessionId = undefined) =>
			new Promise((resolve, reject) => {
				lastId++;
				waiting.set(lastId, { resolve, reject });
				socket.send(JSON.stringify({ id: lastId, method, params, sessionId }));
			})
	};
};

/** Opens the app in its own context, with its own localStorage, so the checks can run at the same time. */
const openApp = async (browser, url, saved) => {
	const { browserContextId } = await browser.send('Target.createBrowserContext');
	const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank', browserContextId, width: 500, height: 900 });
	const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true });
	const send = (method, params) => browser.send(method, params, sessionId);
	const errors = [];

	browser.listen((message) => {
		if (message.sessionId === sessionId && message.method === 'Runtime.exceptionThrown') {
			const { exception, text } = message.params.exceptionDetails;

			errors.push((exception?.description ?? text).split('\n')[0]);
		}
	});

	const run = async (expression) => {
		const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });

		if (exceptionDetails) {
			throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
		}

		return result.value;
	};
	const card = () => run(`document.querySelector('.smartfittext-text')?.innerText`);
	const menu = () => run(`[...document.querySelectorAll('.menubar-trigger')].map(item => item.innerText.replace(/\\s+/g, ' '))`);
	const click = async (selector, text = '') => {
		const find = `[...document.querySelectorAll('${selector}')].find(item => item.innerText.includes(${JSON.stringify(text)}))`;

		await waitFor(`${selector} ${text}`, () => run(`!!${find}`));
		const point = await run(`(() => {
			const item = ${find};
			item.scrollIntoView({ block: 'nearest' });
			const box = item.getBoundingClientRect();
			return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
		})()`);

		for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
			await send('Input.dispatchMouseEvent', { type, ...point, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
		}
	};

	await send('Runtime.enable');
	await send('Page.enable');
	await send('Emulation.setFocusEmulationEnabled', { enabled: true });
	await send('Page.addScriptToEvaluateOnNewDocument', {
		source: `if (!sessionStorage.seeded) {
			Object.entries(${JSON.stringify(saved)}).forEach(([key, value]) => localStorage.setItem(key, value));
			sessionStorage.seeded = 1;
		}`
	});
	await send('Page.navigate', { url });
	await waitFor('the menu', () => run(`document.querySelectorAll('.menubar-trigger').length > 0`));
	await sleep(600);

	return {
		errors, run, card, menu, click,
		next: () => click('.change-word-button', 'Дальше'),
		reload: async () => {
			await send('Page.reload');
			await sleep(1000);
		},
		choosePair: async (from, to) => {
			await click('.menubar-trigger', from);
			await click('.menubar-item', to);
			await sleep(800);
		},
		/** Every text the card shows during the given time. */
		watchCard: ms => run(`new Promise((resolve) => {
			const seen = new Set();
			const end = performance.now() + ${ms};
			const look = () => {
				seen.add(document.querySelector('.smartfittext-text').innerText);
				performance.now() < end ? requestAnimationFrame(look) : resolve([...seen]);
			};
			look();
		})`)
	};
};

const checks = {
	'a card turns over and shows the translation': [{}, async (app) => {
		const word = await app.card();

		await app.click('.flipcard');
		await sleep(700);
		const back = await app.card();

		return [word && back === translate(animals, 'ru', 'sk', word), { word, back }];
	}],
	'"next" right after turning over shows only the new word': [{}, async (app) => {
		await app.click('.flipcard');
		await sleep(120);
		await app.next();
		await sleep(40);
		const seen = await app.watchCard(700);

		return [seen.length === 1 && translate(animals, 'ru', 'sk', seen[0]), seen];
	}],
	'"next" right after turning back does not return the old word': [{}, async (app) => {
		const old = await app.card();

		await app.click('.flipcard');
		await sleep(700);
		await app.click('.flipcard');
		await sleep(80);
		await app.next();
		await sleep(40);
		const seen = await app.watchCard(700);

		return [seen.length === 1 && seen[0] !== old, { old, seen }];
	}],
	'changing the pair opens its first topic': [{ 'app-topic': '15' }, async (app) => {
		await app.choosePair('ru-sk', 'ru-en');
		const card = await app.card();
		const menu = await app.menu();

		return [translate(general, 'ru', 'en', card) && menu[0].includes('Общие 1'), { card, menu }];
	}],
	'a language that is not in the new pair is replaced': [{ 'app-lang': 'sk' }, async (app) => {
		await app.choosePair('ru-sk', 'ru-en');
		const before = await app.card();

		await app.reload();
		const after = await app.card();

		return [translate(general, 'ru', 'en', before) && translate(general, 'ru', 'en', after), { before, after }];
	}],
	'a saved state that does not fit is corrected': [{ 'app-lang': 'sk', 'app-lang-pair': 'ru-en', 'app-topic': '15' }, async (app) => {
		const card = await app.card();

		return [translate(general, 'ru', 'en', card), { card, menu: await app.menu() }];
	}],
	'an English word has no gender, a Russian one has': [{ 'app-lang-pair': 'ru-en' }, async (app) => {
		const gender = () => app.run(`document.querySelector('.gender')?.innerText ?? null`);
		const front = await gender();

		await app.click('.flipcard');
		await sleep(700);
		const back = await gender();

		return [front && back === null, { front, back }];
	}],
	'the quiz marks right and wrong answers': [{ 'app-lang-pair': 'ru-en', 'app-learn-type': '1' }, async (app) => {
		const right = translate(general, 'ru', 'en', await app.card());
		const variants = await app.run(`[...document.querySelectorAll('.variant')].map(item => item.innerText)`);
		const marked = name => app.run(`document.querySelector('.variant.${name}')?.innerText`);
		const wrong = variants.find(item => item !== right);

		await app.click('.variant', wrong);
		const incorrect = await waitFor('the wrong mark', () => marked('incorrect'));

		await app.click('.variant', right);
		const correct = await waitFor('the right mark', () => marked('correct'));

		return [variants.length === 4 && incorrect === wrong && correct === right, { right, variants, incorrect, correct }];
	}]
};

if (!browserPath) {
	console.log('Edge or Chrome was not found. Set its path in BROWSER.');
	process.exit(2);
}

const temp = mkdtempSync(path.join(tmpdir(), 'lang-cards-check-'));
const dist = process.env.DIST ? path.resolve(process.env.DIST) : path.join(temp, 'dist');
const profile = path.join(temp, 'profile');

process.chdir(root); // the aliases in vite.config.js start from here
if (!process.env.DIST) {
	await build({ logLevel: 'error', build: { outDir: dist, emptyOutDir: true } });
}
const server = await preview({ logLevel: 'error', build: { outDir: dist }, preview: { host: '127.0.0.1', port: 5199 } });
const child = spawn(browserPath, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const closed = new Promise(resolve => child.once('exit', resolve));
let browser;

try {
	const portFile = path.join(profile, 'DevToolsActivePort');
	const [port, address] = await waitFor('the browser', () => {
		const lines = existsSync(portFile) ? readFileSync(portFile, 'utf8').split('\n') : [];

		return lines.length > 1 && lines;
	});

	browser = await connect(`ws://127.0.0.1:${port}${address}`);
	await Promise.all(Object.entries(checks).map(async ([name, [saved, steps]]) => {
		try {
			const app = await openApp(browser, server.resolvedUrls.local[0], saved);
			const [ok, details] = await steps(app);

			check(name, ok && !app.errors.length, { details, errors: app.errors });
		} catch (error) {
			check(name, false, error.message);
		}
	}));
} finally {
	await browser?.send('Browser.close').catch(() => {});
	await Promise.race([closed, sleep(3000)]);
	child.kill();
	await server.close();
	rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}

console.log(failed ? `${failed} failed` : 'ok');
process.exit(failed ? 1 : 0);
