// Checks the app in Edge or Chrome without a window: cards, the quiz, topics and settings, a saved state that does
// not fit, fast clicks, small and sideways screens. Takes about 10 seconds.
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
const readSetTitle = file => JSON.parse(readFileSync(path.join(root, 'src/assets/words', file), 'utf8')).title.ru;
const animals = readSet('ru-sk/animals.json');
const general = readSet('ru-en/general.json');
const topics = JSON.parse(readFileSync(path.join(root, 'src/assets/words/ru-sk/topics.json'), 'utf8'));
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
	const card = () => run(`visibleSide()?.querySelector('.smartfittext-text').innerText`);
	const gender = () => run(`visibleSide().querySelector('.gender')?.innerText ?? null`);
	const topBar = () => run(`Object.fromEntries(['.topic-button-title', '.topic-button-group', '.direction-button', '.choice-item[aria-pressed=true]']
		.map(name => [name, document.querySelector('.topbar ' + name).innerText.replace(/\\s+/g, ' ')]))`);
	const click = async (selector, text = '') => {
		const find = `[...document.querySelectorAll('${selector}')].find(item => item.innerText.includes(${JSON.stringify(text)}))`;

		await waitFor(`${selector} ${text}`, () => run(`${find}?.getBoundingClientRect().width > 0`));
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

	const key = async (name) => {
		for (const type of ['keyDown', 'keyUp']) {
			await send('Input.dispatchKeyEvent', { type, key: name, code: name, windowsVirtualKeyCode: { Escape: 27 }[name] });
		}
	};

	await send('Runtime.enable');
	await send('Page.enable');
	await send('Emulation.setFocusEmulationEnabled', { enabled: true });
	await send('Page.addScriptToEvaluateOnNewDocument', {
		source: `if (!sessionStorage.seeded) {
			Object.entries(${JSON.stringify({ 'app-ui-lang': 'ru', 'app-topic': 'animals.json', ...saved })}).forEach(([key, value]) => localStorage.setItem(key, value));
			sessionStorage.seeded = 1;
		}
		// The side of the card that is seen: the other one is in the page too.
		window.visibleSide = () => {
			const box = document.querySelector('.deck, .question')?.getBoundingClientRect();
			return box && document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.closest('.wordcard');
		};`
	});
	await send('Page.navigate', { url });
	await waitFor('a card', card);
	await sleep(600);

	return {
		errors, run, card, gender, topBar, click, key,
		/** Turns the page into the screen of a phone. */
		phone: async (width, height) => {
			await send('Emulation.setTouchEmulationEnabled', { enabled: true });
			await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
			await sleep(400);
		},
		stopAnimation: () => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }),
		/** What does not fit: elements beyond the edge of the screen and a word that is larger than the card or too small to
		 * read. The title of the topic is cut on purpose. */
		misfits: () => run(`(() => {
			const outside = [...document.querySelectorAll('.topbar > *, .choice-item, .wordcard, .variant, .change-word-button')].filter((item) => {
				const box = item.getBoundingClientRect();
				return box.top < 0 || box.left < 0 || box.bottom > innerHeight || box.right > innerWidth || item.scrollWidth > item.clientWidth + 1;
			}).map(item => item.className + ' "' + item.innerText.slice(0, 40) + '"');
			for (const text of document.querySelectorAll('.smartfittext-text')) {
				const small = parseFloat(getComputedStyle(text).fontSize) < 15;
				if (small || text.offsetHeight > text.parentElement.clientHeight || text.scrollWidth > text.parentElement.clientWidth) {
					outside.push('word "' + text.innerText + '"' + (small ? ' is too small' : ''));
				}
			}
			return outside;
		})()`),
		next: () => click('.change-word-button', 'Дальше'),
		reload: async () => {
			await send('Page.reload');
			await sleep(1000);
		},
		choosePair: async (name) => {
			await click('.settings-button');
			await click('.settings .choice-item', name);
			await click('.panel-close');
			await sleep(800);
		},
		/** Every text the card shows during the given time. */
		watchCard: ms => run(`new Promise((resolve) => {
			const seen = new Set();
			const end = performance.now() + ${ms};
			const look = () => {
				const word = visibleSide()?.querySelector('.smartfittext-text').innerText;
				word && seen.add(word);
				performance.now() < end ? requestAnimationFrame(look) : resolve([...seen]);
			};
			look();
		})`)
	};
};

// The topic with the longest texts.
const longWords = { 'app-topic': 'b1_descriptions.json' };

/** Goes through all the words of the topic on the screens of a common phone and of a small one, without the system bars. */
const fitsOnPhone = async (app) => {
	const { length } = readSet(`ru-sk/${longWords['app-topic']}`);
	const wrong = [];

	await app.stopAnimation(); // a card that is still moving in is beyond the edge

	for (const [width, height] of [[411, 850], [360, 590], [860, 363], [640, 312]]) {
		await app.phone(width, height);
		for (let i = 0; i < length; i++) {
			const misfits = await app.misfits();

			misfits.length && wrong.push({ screen: `${width}x${height}`, misfits });
			await app.run(`document.querySelector('.change-word-button.next').click()`);
			await sleep(30);
		}
	}

	return [!wrong.length, wrong.slice(0, 3)];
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
	'the chosen topic is kept after a restart': [{}, async (app) => {
		await app.click('.topic-button');
		await app.click('.panel .choice-item', 'Слова A2');
		await app.click('.topic', 'Погода');
		await app.reload();
		const card = await app.card();
		const topBar = await app.topBar();

		const chosen = topBar['.topic-button-title'] === readSetTitle('ru-sk/weather.json') && topBar['.topic-button-group'] === 'Слова A2';

		return [translate(readSet('ru-sk/weather.json'), 'ru', 'sk', card) && chosen, { card, topBar }];
	}],
	'a pair without the chosen topic opens its first one': [{ 'app-topic': 'kitchen.json' }, async (app) => {
		await app.choosePair('английский');
		const card = await app.card();
		const topBar = await app.topBar();

		return [translate(general, 'ru', 'en', card) && topBar['.topic-button-title'].includes('Общие 1'), { card, topBar }];
	}],
	'a language that is not in the new pair is replaced': [{ 'app-lang': 'sk' }, async (app) => {
		await app.choosePair('английский');
		const before = await app.card();

		await app.reload();
		const after = await app.card();

		return [translate(general, 'ru', 'en', before) && translate(general, 'ru', 'en', after), { before, after }];
	}],
	'a saved state that does not fit is corrected': [{ 'app-lang': 'sk', 'app-lang-pair': 'ru-en', 'app-topic': '15' }, async (app) => {
		const card = await app.card();

		return [translate(general, 'ru', 'en', card), { card, topBar: await app.topBar() }];
	}],
	'the direction turns the words around, not the interface': [{}, async (app) => {
		await app.click('.direction-button');
		await sleep(400);
		const card = await app.card();
		const topBar = await app.topBar();

		await app.reload();
		const after = await app.topBar();

		const turned = item => item['.direction-button'].toLowerCase() === 'sk ru' && item['.topic-button-title'] === 'Животные';

		return [translate(animals, 'sk', 'ru', card) && turned(topBar) && turned(after), { card, topBar, after }];
	}],
	'every topic is in a group, and Esc closes the list': [{}, async (app) => {
		await app.click('.topic-button');
		const groups = await waitFor('the groups', () => app.run(`[...document.querySelectorAll('.panel .choice-item')].map(item => item.innerText)`));
		const shown = [];

		for (const group of groups) {
			await app.click('.panel .choice-item', group);
			await sleep(60);
			shown.push(...await app.run(`[...document.querySelectorAll('.topic')].map(item => item.innerText.trim())`));
		}
		await app.key('Escape');
		await sleep(200);
		const open = await app.run(`!!document.querySelector('.panel')`);
		const missing = topics.map(topic => topic.title.ru).filter(title => !shown.includes(title));

		return [!open && groups.length > 1 && !missing.length && shown.length === topics.length, { groups, open, missing }];
	}],
	'the settings are kept after a restart': [{}, async (app) => {
		await app.click('.settings-button');
		await app.click('.settings .choice-item', 'словацкий');
		await app.run(`[...document.querySelectorAll('.settings .choice:not(.list) .choice-item')][1].click()`);
		await waitFor('the Slovak interface', () => app.run(`document.querySelector('.panel h2').innerText === 'Nastavenia'`));
		await app.click('.theme-nordic');
		await app.reload();
		const { next, theme } = await app.run(`({ next: document.querySelector('.change-word-button.next').innerText, theme: document.body.className })`);
		const { '.topic-button-title': title } = await app.topBar();

		return [next === 'Ďalej' && theme === 'theme-nordic' && title === 'Zvieratá', { next, theme, title }];
	}],
	'cards fit on a phone, upright and sideways': [longWords, fitsOnPhone],
	'the quiz fits on a phone, upright and sideways': [{ ...longWords, 'app-learn-type': '1' }, fitsOnPhone],
	'the licenses name every library, and closing them returns to the settings': [{}, async (app) => {
		await app.click('.settings-button');
		await app.click('.licenses-button');
		const texts = await waitFor('the licenses', () => app.run(`(() => {
			const items = [...document.querySelectorAll('.licenses details')];
			return items.length && Object.fromEntries(items.map(item => [item.querySelector('summary').innerText, item.querySelector('pre').textContent.length]));
		})()`));
		const { dependencies } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
		const missing = Object.keys(dependencies).filter(name => !(texts[name] > 500));

		await app.key('Escape');
		await sleep(200);
		const settings = await app.run(`!!document.querySelector('.settings')`);

		return [!missing.length && settings, { missing, texts, settings }];
	}],
	'an English word has no gender, a Russian one has': [{ 'app-lang-pair': 'ru-en' }, async (app) => {
		const front = await app.gender();

		await app.click('.flipcard');
		await sleep(700);
		const back = await app.gender();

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
// From a subfolder, as on GitHub Pages.
const server = await preview({ base: '/lang_cards/', logLevel: 'error', build: { outDir: dist }, preview: { host: '127.0.0.1', port: 5199 } });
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
