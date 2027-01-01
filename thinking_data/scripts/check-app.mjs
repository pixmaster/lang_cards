// Checks the app in Edge or Chrome without a window: cards, the quiz, progress, topics and settings, a saved state that does
// not fit, fast clicks, small and sideways screens, the microphone with a sound made by the browser. Takes about 20 seconds.
//   node thinking_data/scripts/check-app.mjs
// Builds the app into a temporary folder: dist/ is not touched. The browser gets a temporary profile.
// ONLY=text runs only the checks with this text in the name. DIST=folder checks another build, to compare with.
// BROWSER=path sets the browser. SHOTS=folder saves pictures of the result of a round and of the list of topics on the
// screens of phones, and of the main screens in every theme: as they are and as a projector shows them on a wall that is
// not dark.
/* eslint-disable no-console */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
const animalsRuEn = readSet('ru-en/animals.json');
const phrases = readSet('ru-sk/ph_polite.json');
const { themes } = JSON.parse(readFileSync(path.join(root, 'src/assets/settings.json'), 'utf8'));
const topics = JSON.parse(readFileSync(path.join(root, 'src/assets/words/ru-sk/topics.json'), 'utf8'));
const translate = (words, from, to, word) => words.find(item => item[from].word === word)?.[to].word;

const today = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
/** Progress as the app saves it: `records` are by the number of the word in the set. */
const progressOf = (words, records) => ({
	'app-progress-ru-sk': JSON.stringify(Object.fromEntries(Object.entries(records).map(([i, record]) => [`${words[i].ru.word}|${words[i].sk.word}`, record])))
});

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

		// A panel moves when it opens: a click at that time would hit the line next to it.
		await waitFor(`${selector} ${text}`, () => run(`(() => {
			const item = ${find};
			return item?.getBoundingClientRect().width > 0 && !item.closest('.panel')?.getAnimations().some(({ playState }) => playState === 'running');
		})()`));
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
	const speechState = () => run(`document.querySelector('.speak-text')?.className.split(' ')[1]`);
	/** Holds the button of the microphone for a second and gives what has come of it. */
	const speak = async () => {
		for (let i = 0; i < 5; i++) {
			const point = await run(`(() => {
				const box = document.querySelector('.speak-button').getBoundingClientRect();
				return { x: box.x + box.width / 2, y: box.y + box.height / 2, button: 'left', clickCount: 1 };
			})()`);

			await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...point });
			const started = await waitFor('the microphone', async () => {
				const state = await speechState();

				return ['listening', 'ready', 'failed', 'noMicrophone'].includes(state) && state;
			});

			started === 'listening' && await sleep(1000);
			await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point });
			if (started !== 'ready') { // the first time it only loads
				return waitFor('the recognition', async () => {
					const state = await speechState();

					return !['listening', 'thinking'].includes(state) && state;
				});
			}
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
		errors, run, card, gender, topBar, click, key, speak,
		/** From now on the recognizer hears this, or what is on the card when the text is `null`. Before the first `speak`. */
		hear: text => run(`window.heard = ${JSON.stringify(text)};
			window.Worker = class extends EventTarget {
				postMessage({ id, pcm, hint }) {
					setTimeout(() => this.dispatchEvent(new MessageEvent('message', { data: { id, text: pcm ? heard ?? hint ?? '' : '' } })));
				}
			};`),
		/** Turns the page into the screen of a phone. */
		phone: async (width, height) => {
			await send('Emulation.setTouchEmulationEnabled', { enabled: true });
			await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
			await sleep(400);
		},
		/** Runs before the app after the next `reload`. */
		inject: source => send('Page.addScriptToEvaluateOnNewDocument', { source }),
		stopAnimation: () => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }),
		/** What does not fit: elements beyond the edge of the screen and a word that is larger than the card or too small to
		 * read. The title of the topic is cut on purpose. */
		misfits: () => run(`(() => {
			const outside = [...document.querySelectorAll('.panel-head > *, .topbar > *, .choice-item, .wordcard, .variant, .speak-button, .speak-text, .change-word-button, .answer, .round-end, .round-end > *, .next-topic, .next-topic-title')].filter((item) => {
				const box = item.getBoundingClientRect();
				return box.top < 0 || box.left < 0 || box.bottom > innerHeight || box.right > innerWidth || item.scrollWidth > item.clientWidth + 1;
			}).map(item => item.className + ' "' + item.innerText.slice(0, 40) + '"');
			for (const text of document.querySelectorAll('.smartfittext-text')) {
				const small = parseFloat(getComputedStyle(text).fontSize) < 15;
				if (small || text.offsetHeight > text.parentElement.clientHeight || text.scrollWidth > text.parentElement.clientWidth) {
					outside.push('word "' + text.innerText + '"' + (small ? ' is too small' : ''));
				}
			}
			const result = document.querySelector('.round-end')?.getBoundingClientRect();
			for (const item of document.querySelectorAll('.round-end > *')) {
				const box = item.getBoundingClientRect();
				if (box.top < result.top || box.bottom > result.bottom || box.height < 3) {
					outside.push('in the result: ' + (item.innerText || item.className));
				}
			}
			return outside;
		})()`),
		shot: async file => writeFileSync(file, (await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'),
		next: () => click('.change-word-button', 'Дальше'),
		/** Turns the card over and answers. */
		answer: async (known) => {
			await click('.flipcard');
			await click(known ? '.answer.known' : '.answer:not(.known)');
			await sleep(60);
		},
		/** What is saved about a word, by its Russian text. */
		record: word => run(`Object.entries(JSON.parse(localStorage.getItem('app-progress-ru-sk')) ?? {}).find(([key]) => key.startsWith(${JSON.stringify(word)} + '|'))?.[1] ?? null`),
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

/** Two words to review, in two topics, and one that has been started but is not due. */
const startedCards = [animals[0], phrases[0], animals[1]];
const reviewed = progressOf(startedCards, [today, today - 3, today + 1].map(due => ({ ru: { level: 1, due } })));

/** The titles of a group as the list shows them. */
const titlesOf = group => topics.filter(topic => topic.group === group).map(topic => topic.title.ru).sort((a, b) => a.localeCompare(b, 'ru'));
const fileOf = title => `ru-sk/${topics.find(topic => topic.title.ru === title).file}`;
/** Every word of a set has been answered and none is due. */
const allWaiting = words => progressOf(words, words.map(() => ({ ru: { level: 2, due: today + 2 } })));

/** Goes to the result of the round without answering. */
const toRoundEnd = async (app) => {
	for (let i = 0; i < 25 && !await app.run(`!!document.querySelector('.round-end')`); i++) {
		await app.run(`document.querySelector('.change-word-button.next').click()`);
		await sleep(30);
	}
};
/** The words of all topics, the single ones or the phrases. */
const wordsIn = (...groups) => topics.filter(({ group }) => groups.includes(group)).flatMap(({ file }) => readSet(`ru-sk/${file}`));
const [allWords, allPhrases] = [wordsIn('words-a1', 'words-a2'), wordsIn('phrases', 'phrases-b1')];
const isOneOf = (words, text) => words.some(({ ru, sk }) => ru.word === text || sk.word === text);
const chooseScope = async (app, name) => {
	await app.click('.topic-button');
	await app.click('.scopes .choice-item', name);
	await sleep(200);
};
/** What is saved for all words has the same names, with another beginning. */
const forAll = saved => Object.fromEntries(Object.entries(saved).map(([key, value]) => [key.replace('app-', 'app-all-'), value]));
const nextTitle = app => app.run(`document.querySelector('.next-topic-title')?.innerText ?? null`);

/** Android and GitHub for the update: the installed version is 0.0.9, and the page says how the download goes. */
const fakeUpdater = `
	const answers = { getInfo: () => ({ version: '0.0.9' }), install: options => new Promise((finish, fail) => Object.assign(window, { asked: options, finish, fail })) };
	const load = window.fetch;

	window.Capacitor = {
		PluginHeaders: [['App', 'getInfo'], ['Updater', 'install']].map(([name, method]) => ({
			name, methods: [{ name: method, rtype: 'promise' }, { name: 'addListener' }, { name: 'removeListener' }]
		})),
		nativePromise: async (plugin, method, options) => answers[method](options),
		nativeCallback: async (plugin, method, { eventName }, callback) => {
			window[eventName] = callback;
		}
	};
	window.fetch = (url, options) => (String(url).startsWith('https://api.github.com/') ?
		Promise.resolve(new Response(JSON.stringify({
			tag_name: 'v' + (localStorage.latest ?? '0.0.10'),
			assets: [{ name: 'lang-cards.apk', size: 38192585, browser_download_url: 'https://github.com/apk' }]
		}))) :
		load(url, options));
`;

// The topic with the longest texts.
const longWords = { 'app-topic': 'b1_descriptions.json' };

/** Goes through all the words of the topic on the screens of a common phone and of a small one, without the system bars. */
const fitsOnPhone = async (app) => {
	const { length } = readSet(`ru-sk/${longWords['app-topic']}`); // the same in every pair
	const wrong = [];

	await app.stopAnimation(); // a card that is still moving in is beyond the edge

	for (const [width, height] of [[411, 850], [360, 590], [860, 363], [640, 312]]) {
		const seen = new Set();
		const look = async () => {
			const misfits = await app.misfits();

			misfits.length && wrong.push({ screen: `${width}x${height}`, misfits });
		};

		await app.phone(width, height);
		if (await app.run(`!!document.querySelector('.flipcard')`)) {
			await app.click('.flipcard');
			await waitFor('the answers', () => app.run(`!!document.querySelector('.answers')`));
			await look();
			await app.click('.flipcard');
			await waitFor('the front side', () => app.run(`!document.querySelector('.answers')`));
		}
		// The words come in rounds, with the result of the round between them.
		for (let i = 0; seen.size <= length && i < length * 3; i++) {
			await look();
			seen.add(await app.run(`document.querySelector('.wordcard .smartfittext-text')?.innerText ?? 'the result'`));
			await app.run(`document.querySelector('.change-word-button.next').click()`);
			await sleep(30);
		}
		seen.size <= length && wrong.push({ screen: `${width}x${height}`, seen: seen.size, length });
	}

	return [!wrong.length, wrong.slice(0, 3)];
};

/** The texts on the screen that are hard to read: the contrast with what is behind them, as WCAG counts it. */
const paleTexts = (app, least) => app.run(`(() => {
	const parse = color => color.match(/[\\d.]+/g).map(Number);
	const light = color => parse(color).slice(0, 3).map(value => value / 255)
		.map(value => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
		.reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i], 0);
	const behind = (item) => {
		const color = getComputedStyle(item).backgroundColor;
		return parse(color)[3] === 0 ? behind(item.parentElement) : color;
	};
	const contrast = (item) => {
		const [low, high] = [light(getComputedStyle(item).color), light(behind(item))].sort((a, b) => a - b);
		return (high + 0.05) / (low + 0.05);
	};
	return [...document.querySelectorAll('#app *, .panel *')]
		.filter(item => item.getClientRects().length && !item.closest(':disabled') && [...item.childNodes].some(node => node.nodeType === 3 && node.data.trim()))
		.map(item => [item.className + ' "' + item.innerText.slice(0, 20) + '"', Math.round(contrast(item) * 10) / 10])
		.filter(([, value]) => value < ${least});
})()`);

const checks = {
	// A projector takes away a part of the contrast, so the light theme needs more of it.
	'no text is pale in any theme, and in the light one there is contrast to spare': [reviewed, async (app) => {
		const wrong = [];
		const look = async (screen) => {
			for (const theme of themes) {
				await app.run(`document.body.className = 'theme-${theme}'`);
				const pale = await paleTexts(app, theme === 'light' ? 5.4 : 3.5);

				pale.length && wrong.push({ screen, theme, pale });
				if (process.env.SHOTS) {
					await app.shot(path.join(process.env.SHOTS, `theme-${theme}-${screen}.png`));
					// The light of the room is added to everything, so black turns grey.
					const wall = filter => app.run(`document.querySelectorAll(':root, .panel').forEach(item => item.style.filter = '${filter}')`);

					await wall('brightness(0.6) contrast(0.6) brightness(1.25)');
					await app.shot(path.join(process.env.SHOTS, `theme-${theme}-${screen}-wall.png`));
					await wall('');
				}
			}
			await app.run(`document.body.className = 'theme-${themes[0]}'`);
		};

		await app.stopAnimation();
		// A word of each gender, on both sides of the card.
		await app.run(`document.querySelectorAll('.wordcard-head').forEach((head) => {
			head.innerHTML = ['M', 'F', 'N', 'P'].map(name => '<span class="gender gender-' + name + '">' + name + '</span>').join('') + head.innerHTML;
		})`);
		await look('front');
		await app.click('.flipcard');
		await waitFor('the answers', () => app.run(`!!document.querySelector('.answers')`));
		await look('back');
		await app.click('.topic-button');
		await look('topics');
		await app.click('.scopes .choice-item', 'Все слова');
		await look('all');
		await app.click('.scopes .choice-item', 'По темам');
		await app.click('.panel-close');
		await app.click('.settings-button');
		await app.click('.reset-button');
		await look('settings');
		await app.click('.panel-close');
		await app.click('.modes .choice-item', 'Варианты');
		const right = translate(animals, 'ru', 'sk', await app.card());

		await app.click('.variant', right);
		await look('right');
		await app.next();
		const word = translate(animals, 'ru', 'sk', await app.card());

		await app.click('.variant', await app.run(`[...document.querySelectorAll('.variant')].map(item => item.innerText).find(item => item !== ${JSON.stringify(word)})`));
		await look('wrong');
		await toRoundEnd(app);
		await look('round-end');

		return [!wrong.length, wrong];
	}],
	'a button under the mouse does not get closer to the background, in every theme': [{}, async (app) => {
		const wrong = [];

		await app.stopAnimation();
		await app.click('.direction-button'); // the mouse stays on it
		await waitFor('the mouse on the button', () => app.run(`document.querySelector('.direction-button').matches(':hover')`));
		for (const theme of themes) {
			const [brightness, { background, surface }] = await app.run(`(() => {
				document.body.className = 'theme-${theme}';
				const button = document.querySelector('.direction-button');
				const value = item => getComputedStyle(item).backgroundColor.match(/\\d+/g).map(Number).reduce((sum, part) => sum + part);
				return [Number(getComputedStyle(button).filter.match(/[\\d.]+/)?.[0]), { background: value(document.body), surface: value(button) }];
			})()`);

			!((surface - background) * (brightness - 1) > 0) && wrong.push({ theme, brightness, background, surface });
		}

		return [!wrong.length, wrong];
	}],
	'a card turns over and shows the translation': [{}, async (app) => {
		const word = await app.card();

		await app.click('.flipcard');
		await sleep(700);
		const back = await app.card();

		return [word && back === translate(animals, 'ru', 'sk', word), { word, back }];
	}],
	'an answer right after turning over shows only the new word': [{}, async (app) => {
		await app.click('.flipcard');
		await sleep(120);
		await app.click('.answer.known');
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
	'another pair opens the same topic': [{ 'app-topic': 'kitchen.json' }, async (app) => {
		await app.choosePair('русский – английский');
		const [card, topBar] = [await app.card(), await app.topBar()];

		await app.choosePair('английский – словацкий');
		const [cardEnSk, topBarEnSk] = [await app.card(), await app.topBar()];
		const russian = translate(readSet('ru-en/kitchen.json'), 'ru', 'en', card) && topBar['.topic-button-title'] === readSetTitle('ru-en/kitchen.json');
		// This pair has no titles in Russian, the language of the interface.
		const english = translate(readSet('en-sk/kitchen.json'), 'en', 'sk', cardEnSk) && topBarEnSk['.topic-button-title'] === 'Kitchen and cooking';

		return [russian && english, { card, topBar, cardEnSk, topBarEnSk }];
	}],
	'a language that is not in the new pair is replaced': [{ 'app-lang': 'sk' }, async (app) => {
		await app.choosePair('русский – английский');
		const before = await app.card();

		await app.reload();
		const after = await app.card();

		return [translate(animalsRuEn, 'ru', 'en', before) && translate(animalsRuEn, 'ru', 'en', after), { before, after }];
	}],
	'a saved state that does not fit is corrected': [{ 'app-lang': 'sk', 'app-lang-pair': 'ru-en', 'app-topic': '15' }, async (app) => {
		const card = await app.card();

		return [translate(readSet('ru-en/adjectives_1.json'), 'ru', 'en', card), { card, topBar: await app.topBar() }]; // the first topic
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
		const groups = await waitFor('the groups', () => app.run(`[...document.querySelectorAll('.topics-head .choice-item')].map(item => item.innerText)`));
		const shown = [];

		for (const group of groups) {
			await app.click('.panel .choice-item', group);
			await sleep(60);
			shown.push(...await app.run(`[...document.querySelectorAll('.topic-name')].map(item => item.innerText.trim())`));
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
	'the quiz with English and Slovak fits on a phone': [{ ...longWords, 'app-lang-pair': 'en-sk', 'app-learn-type': '1' }, fitsOnPhone],
	'a known word is saved for tomorrow, an unknown one comes back after three cards': [{}, async (app) => {
		const first = await app.card();

		await app.answer(false);
		const second = await app.card();

		await app.answer(true);
		for (let i = 0; i < 2; i++) {
			await app.next();
			await sleep(60);
		}
		const again = await app.card();
		const [wrong, right] = [await app.record(first), await app.record(second)];

		await app.reload();
		const kept = await app.record(second);
		const saved = wrong.ru.level === 0 && wrong.ru.due === today && right.ru.level === 1 && right.ru.due === today + 1;

		return [again === first && saved && kept?.ru.level === 1, { first, second, again, wrong, right, kept }];
	}],
	'going back and answering again corrects a wrong tap': [progressOf(animals, Object.fromEntries(animals.map((_, i) => [i, { ru: { level: 2, due: today } }]))), async (app) => {
		const word = await app.card();

		await app.answer(false);
		const wrong = await app.record(word);

		await app.click('.change-word-button.back');
		await sleep(60);
		const same = await app.card() === word;

		await app.answer(true);
		const right = await app.record(word);

		return [same && wrong.ru.level === 0 && right.ru.level === 3 && right.ru.due === today + 7, { same, wrong, right }];
	}],
	'after a round come more words, as many as one wants': [{}, async (app) => {
		const results = [];

		await app.stopAnimation();
		for (let round = 0; round < 5; round++) {
			for (let i = 0; i < 25 && !await app.run(`!!document.querySelector('.round-end')`); i++) {
				await app.run(`document.querySelector('.flipcard').click()`);
				await sleep(20);
				await app.run(`document.querySelector('.answer.known').click()`);
				await sleep(20);
			}
			results.push(await app.run(`document.querySelector('.round-end').innerText.replace(/\\s+/g, ' ')`));
			await app.click('.change-word-button', 'Ещё слова');
			await sleep(100);
		}
		const started = await app.run(`Object.keys(JSON.parse(localStorage.getItem('app-progress-ru-sk'))).length`);

		return [await app.card() && started === animals.length && results[0].startsWith('Вспомнили сразу: 15 из 15') && results[4].includes('Можно продолжать'), { results, started }];
	}],
	'after a round one can go on with the next topic, and one with nothing to do is skipped': [
		allWaiting(readSet(fileOf(titlesOf('words-a1')[titlesOf('words-a1').indexOf('Животные') + 1]))),
		async (app) => {
			const titles = titlesOf('words-a1');
			const expected = titles[titles.indexOf('Животные') + 2];

			await toRoundEnd(app);
			const offered = await nextTitle(app);

			await app.click('.next-topic');
			await sleep(400);
			const title = (await app.topBar())['.topic-button-title'];
			const card = await app.card();

			await app.reload();
			const kept = (await app.topBar())['.topic-button-title'];

			return [offered === expected && title === expected && kept === expected && translate(readSet(fileOf(expected)), 'ru', 'sk', card), { expected, offered, title, card, kept }];
		}
	],
	'after the last topic of a group comes the first one of the next group': [{ 'app-topic': fileOf(titlesOf('words-a1').at(-1)).slice(6) }, async (app) => {
		await toRoundEnd(app);
		await app.click('.next-topic', titlesOf('words-a2')[0]);
		await sleep(400);
		const topBar = await app.topBar();

		return [topBar['.topic-button-title'] === titlesOf('words-a2')[0] && topBar['.topic-button-group'] === 'Слова A2', topBar];
	}],
	'after a review one can go on with the current topic': [reviewed, async (app) => {
		await app.click('.topic-button');
		await app.click('.review-button');
		await sleep(400);
		await toRoundEnd(app);
		await app.click('.next-topic', 'Животные');
		await sleep(400);
		const topBar = await app.topBar();

		return [topBar['.topic-button-title'] === 'Животные' && await app.card(), topBar];
	}],
	'the result of a round with the longest texts fits on a phone': [
		{ ...allWaiting(readSet('ru-sk/adjectives_1.json')), 'app-topic': 'adjectives_1.json' },
		async (app) => {
			const wrong = [];

			await app.stopAnimation();
			await toRoundEnd(app);
			// The longest title of all, whatever topic is the next one.
			const longest = topics.map(topic => topic.title.ru).sort((a, b) => b.length - a.length)[0];

			await app.run(`document.querySelector('.next-topic-title').textContent = ${JSON.stringify(longest)}`);
			for (const [width, height] of [[411, 850], [360, 590], [860, 363], [640, 312]]) {
				await app.phone(width, height);
				const misfits = await app.misfits();
				const done = await app.run(`document.querySelector('.round-end').innerText.includes('Можно продолжать')`);

				(misfits.length || !done) && wrong.push({ screen: `${width}x${height}`, misfits, done });
				if (process.env.SHOTS) {
					await app.shot(path.join(process.env.SHOTS, `round-end-${width}x${height}.png`));
				}
			}

			return [!wrong.length, wrong];
		}
	],
	'all words come from all topics, words and phrases in different rounds, and nothing is offered to choose': [{ 'app-lang-pair': 'ru-sk' }, async (app) => {
		await chooseScope(app, 'Все слова');
		const panel = await app.run(`({ topics: document.querySelectorAll('.topic, .topics-head').length, text: document.querySelector('.all-words').innerText.replace(/\\s+/g, ' ') })`);

		await app.click('.start-button');
		await sleep(400);
		const topBar = await app.topBar();
		const [rounds, seen, names] = [[], new Set(), new Set()];
		let noNextTopic = true;

		// What a round has is random: goes on until there have been both. 30 rounds of one kind practically never happen.
		while (rounds.length < 30 && new Set(rounds).size < 2) {
			const cards = [];

			for (let i = 0; i < 25 && !await app.run(`!!document.querySelector('.round-end')`); i++) {
				cards.push(await app.card());
				names.add(await app.run(`document.querySelector('.front .wordcard-foot').innerText`));
				await app.run(`document.querySelector('.change-word-button.next').click()`);
				await sleep(40);
			}
			const kind = [['words', allWords], ['phrases', allPhrases]].find(([, words]) => cards.every(word => isOneOf(words, word)))?.[0];

			rounds.push(kind ?? `mixed: ${cards.join()}`);
			cards.forEach(word => seen.add(word));
			noNextTopic &&= await nextTitle(app) === null;
			await app.click('.change-word-button', 'Ещё слова');
			await sleep(100);
		}
		const counts = panel.text.includes(`Выучено: 0 из ${allWords.length}`) && panel.text.includes(`Выучено: 0 из ${allPhrases.length}`);
		const both = [...new Set(rounds)].sort().join() === 'phrases,words';

		return [
			!panel.topics && counts && topBar['.topic-button-title'] === 'Все слова' && both && seen.size === rounds.length * 15 && names.size > 5 && noNextTopic,
			{ panel, topBar, rounds, seen: seen.size, names: [...names], noNextTopic }
		];
	}],
	'when no words are left for today, the rounds have phrases': [{ 'app-scope': 'all', ...forAll(allWaiting(allWords)) }, async (app) => {
		const seen = [];

		for (let i = 0; i < 15; i++) {
			seen.push(await app.card());
			await app.run(`document.querySelector('.change-word-button.next').click()`);
			await sleep(40);
		}

		return [seen.every(word => isOneOf(allPhrases, word)) && new Set(seen).size === 15, seen];
	}],
	'the topics and all words share neither progress nor choices': [{}, async (app) => {
		const keys = () => app.run(`Object.fromEntries(['app-progress-ru-sk', 'app-all-progress-ru-sk'].map(key => [key, Object.keys(JSON.parse(localStorage.getItem(key)) ?? {})]))`);
		const byTopic = await app.card();

		await app.answer(true);
		await chooseScope(app, 'Все слова');
		await app.click('.start-button');
		await sleep(400);
		const untouched = (await keys())['app-all-progress-ru-sk'].length === 0;
		const mixed = await app.card();

		await app.answer(true);
		await app.click('.direction-button');
		await app.click('.modes .choice-item', 'Варианты');
		await app.reload();
		const all = await app.topBar();
		const saved = await keys();

		await chooseScope(app, 'По темам');
		await app.click('.panel-close');
		await sleep(400);
		const topicsBar = await app.topBar();
		const card = await app.card();

		await chooseScope(app, 'Все слова');
		await app.click('.start-button');
		await sleep(400);
		const again = await app.topBar();
		const is = (bar, title, direction, mode) => bar['.topic-button-title'] === title &&
			bar['.direction-button'].toLowerCase() === direction && bar['.choice-item[aria-pressed=true]'] === mode;
		const apart = Object.values(saved).every(words => words.length === 1) && saved['app-progress-ru-sk'][0].startsWith(`${byTopic}|`) &&
			saved['app-all-progress-ru-sk'][0].startsWith(`${mixed}|`);

		return [
			untouched && apart && is(all, 'Все слова', 'sk ru', 'Варианты') && is(again, 'Все слова', 'sk ru', 'Варианты') &&
			is(topicsBar, 'Животные', 'ru sk', 'Карточки') && translate(animals, 'ru', 'sk', card),
			{ untouched, saved, byTopic, mixed, all, topicsBar, card, again }
		];
	}],
	'all words start with the pair of the topics, and then each has its own': [{ 'app-lang-pair': 'ru-en' }, async (app) => {
		const direction = async () => (await app.topBar())['.direction-button'].toLowerCase();

		await chooseScope(app, 'Все слова');
		await app.click('.start-button');
		await sleep(400);
		const first = await direction();

		await app.choosePair('русский – словацкий');
		const [changed, card] = [await direction(), await app.card()];

		await chooseScope(app, 'По темам');
		await app.click('.panel-close');
		await sleep(600);
		const topicsPair = await direction();

		return [
			first === 'ru en' && changed === 'ru sk' && isOneOf([...allWords, ...allPhrases], card) && topicsPair === 'ru en' && translate(animalsRuEn, 'ru', 'en', await app.card()),
			{ first, changed, card, topicsPair }
		];
	}],
	'a reset touches only what is open: all words or the topics': [
		{ 'app-scope': 'all', ...allWaiting(animals), ...forAll(allWaiting(animals)) },
		async (app) => {
			await app.click('.settings-button');
			const heading = await app.run(`[...document.querySelectorAll('.settings h3')].at(-1).innerText`);

			await app.click('.reset-button');
			await waitFor('the question', () => app.run(`!!document.querySelector('.reset-button.asked')`));
			await app.click('.reset-button');
			await sleep(100);
			const left = await app.run(`['app-progress-ru-sk', 'app-all-progress-ru-sk'].map(key => Object.keys(JSON.parse(localStorage.getItem(key)) ?? {}).length)`);

			return [heading === 'Прогресс · Все слова' && left.join() === `${animals.length},0`, { heading, left }];
		}
	],
	'the choice between topics and all words fits on a phone': [allWaiting(animals), async (app) => {
		const wrong = [];

		await app.stopAnimation();
		for (const name of ['По темам', 'Все слова']) {
			await chooseScope(app, name);
			for (const [width, height] of [[411, 850], [360, 590], [860, 363], [640, 312]]) {
				await app.phone(width, height);
				const misfits = await app.misfits();

				misfits.length && wrong.push({ screen: `${name} ${width}x${height}`, misfits });
				if (process.env.SHOTS) {
					await app.shot(path.join(process.env.SHOTS, `${name === 'По темам' ? 'topics' : 'all'}-${width}x${height}.png`));
				}
			}
			await app.click('.panel-close');
		}

		return [!wrong.length, wrong];
	}],
	'the microphone is in both modes, for topics and for all words, and only when the answer is Slovak': [{ 'app-lang-pair': 'ru-sk' }, async (app) => {
		const seen = {};
		const isThere = () => app.run(`!!document.querySelector('.speak-button')`);

		await app.hear(null);
		for (const scope of ['По темам', 'Все слова']) {
			await chooseScope(app, scope);
			await app.click('.panel-close');
			for (const mode of ['Карточки', 'Варианты']) {
				await app.click('.topbar .choice-item', mode);
				await sleep(100);
				const there = await isThere();
				const state = await app.speak();
				const answered = await app.run(`!!document.querySelector('.flipcard.flipped, .variant.correct')`);

				seen[`${scope}, ${mode}`] = there && state === 'known' && answered && !await isThere();
				await app.next();
			}
			await app.click('.direction-button');
			await sleep(200);
			seen[`${scope}, from Slovak`] = !await isThere();
			await app.click('.direction-button');
			await sleep(200);
		}

		return [Object.values(seen).every(Boolean), seen];
	}],
	'a Slovak answer to an English word can be said aloud too': [{ 'app-lang-pair': 'en-sk' }, async (app) => {
		const word = await app.card();
		const right = translate(readSet('en-sk/animals.json'), 'en', 'sk', word);

		await app.hear(right);
		const state = await app.speak();

		return [right && state === 'known', { word, right, state }];
	}],
	'in the quiz a right word said aloud is an answer, and a wrong one is not': [{ 'app-learn-type': '1' }, async (app) => {
		const word = await app.card();
		const right = translate(animals, 'ru', 'sk', word);
		const wrong = await app.run(`[...document.querySelectorAll('.variant')].map(item => item.innerText).find(item => item !== ${JSON.stringify(right)})`);
		const marked = () => app.run(`[...document.querySelectorAll('.variant.correct, .variant.incorrect')].map(item => item.innerText)`);

		await app.hear(wrong);
		const first = { state: await app.speak(), marked: await marked(), record: await app.record(word) };

		await app.hear(right);
		const second = { state: await app.speak(), marked: await marked(), record: await app.record(word) };

		return [
			first.state === 'unknown' && !first.marked.length && !first.record &&
			second.state === 'known' && second.marked.join() === right && second.record?.ru.level === 1,
			{ word, right, wrong, first, second }
		];
	}],
	'a word said aloud after a wrong tap does not change the answer': [{ 'app-learn-type': '1' }, async (app) => {
		const word = await app.card();
		const right = translate(animals, 'ru', 'sk', word);

		await app.hear(right);
		await app.click('.variant', await app.run(`[...document.querySelectorAll('.variant')].map(item => item.innerText).find(item => item !== ${JSON.stringify(right)})`));
		const state = await app.speak();
		const record = await app.record(word);

		return [state === 'known' && record?.ru.level === 0, { state, record }];
	}],
	'only the first choice in the quiz counts': [{ 'app-learn-type': '1' }, async (app) => {
		const word = await app.card();
		const right = translate(animals, 'ru', 'sk', word);
		const wrong = await app.run(`[...document.querySelectorAll('.variant')].map(item => item.innerText).find(item => item !== ${JSON.stringify(right)})`);

		await app.click('.variant', wrong);
		await app.click('.variant', right);
		await sleep(60);
		const record = await app.record(word);

		return [record.ru.level === 0 && !record.sk, { word, record }];
	}],
	'the topics show progress for the chosen direction, and it can be reset': [progressOf(animals, { 0: { ru: { level: 5, due: today + 9 } }, 1: { ru: { level: 1, due: today - 1 } }, 2: { sk: { level: 1, due: today } } }), async (app) => {
		const counts = async () => {
			await app.click('.topic-button');
			await waitFor('the topics', () => app.run(`!!document.querySelector('.topic')`));
			await sleep(400);
			const texts = await app.run(`[...document.querySelectorAll('.topic-counts')].map(item => item.innerText.replace(/\\s+/g, ' '))`);

			await app.click('.panel-close');

			return texts;
		};
		const before = await counts();

		await app.click('.settings-button');
		await app.click('.reset-button', 'Сбросить');
		const asked = await waitFor('the question', () => app.run(`document.querySelector('.reset-button.asked')?.innerText`));
		const notYet = await app.run(`!!localStorage.getItem('app-progress-ru-sk')`);

		await app.click('.reset-button');
		await sleep(100);
		const disabled = await app.run(`document.querySelector('.reset-button').disabled`);

		await app.click('.panel-close');
		const after = await counts();

		const counted = before.length === 1 && before[0] === `Выучено: 1 из ${animals.length} Повторить: 1`;

		return [counted && notYet && disabled && !after.length, { before, asked, notYet, disabled, after }];
	}],
	'the words to review come from all topics, and then one can go on': [reviewed, async (app) => {
		const seen = {};

		await app.click('.topic-button');
		await app.click('.review-button', 'Повторить сегодня: 2');
		await sleep(400);
		const topBar = await app.topBar();

		for (let i = 0; i < 2; i++) {
			seen[await app.card()] = await app.run(`document.querySelector('.front .wordcard-foot').innerText`);
			await app.answer(true);
		}
		const result = await app.run(`document.querySelector('.round-end').innerText.replace(/\\s+/g, ' ')`);

		await app.click('.change-word-button', 'Ещё слова');
		await sleep(100);
		const more = await app.card();

		await app.click('.topic-button');
		const offered = await app.run(`!!document.querySelector('.review-button')`);

		await app.click('.topic', 'Животные');
		await sleep(400);
		const title = (await app.topBar())['.topic-button-title'];
		const words = seen[animals[0].ru.word] === 'Животные' && seen[phrases[0].ru.word] === readSetTitle('ru-sk/ph_polite.json');
		const texts = topBar['.topic-button-title'] === 'Повторение' && result.includes('Повторять больше нечего');

		return [words && texts && startedCards.some(word => word.ru.word === more) && !offered && title === 'Животные', { topBar, seen, result, more, offered, title }];
	}],
	'the variants of a review are from the topic of the word': [{ ...reviewed, 'app-learn-type': '1' }, async (app) => {
		const wrong = [];

		await app.click('.topic-button');
		await app.click('.review-button');
		await sleep(400);
		for (let i = 0; i < 2; i++) {
			const word = await app.card();
			const set = [animals, phrases].find(words => translate(words, 'ru', 'sk', word));
			const variants = await app.run(`[...document.querySelectorAll('.variant')].map(item => item.innerText)`);

			(variants.length !== 4 || variants.some(variant => !translate(set, 'sk', 'ru', variant))) && wrong.push({ word, variants });
			await app.next();
			await sleep(60);
		}

		return [!wrong.length, wrong];
	}],
	'a review ends when the other direction has nothing to review, and after a reset': [reviewed, async (app) => {
		const titles = [];
		const review = async () => {
			await app.click('.topic-button');
			await app.click('.review-button');
			await sleep(300);
			titles.push((await app.topBar())['.topic-button-title']);
		};
		const back = async () => {
			await sleep(300);
			titles.push((await app.topBar())['.topic-button-title'], await app.card() ? 'a card' : 'empty');
		};

		await review();
		await app.click('.direction-button');
		await back();
		await app.click('.direction-button');
		await review();
		await app.click('.settings-button');
		await app.click('.reset-button');
		await waitFor('the question', () => app.run(`!!document.querySelector('.reset-button.asked')`));
		await app.click('.reset-button');
		await app.click('.panel-close');
		await back();

		return [titles.join() === 'Повторение,Животные,a card,Повторение,Животные,a card', titles];
	}],
	'damaged progress does not keep the app from starting': [{ 'app-progress-ru-sk': '{"кот' }, async (app) => {
		await app.answer(true);

		return [await app.card(), {}];
	}],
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
	'a new version is offered only where the app can update itself, and a failed download can be repeated': [{}, async (app) => {
		const seen = [];
		const look = () => app.run(`document.querySelector('.update-button')?.innerText ?? null`);
		const expect = text => waitFor(`"${text}"`, async () => (await look())?.includes(text)).then(() => seen.push(text));
		const hasDot = () => app.run(`!!document.querySelector('.settings-button.has-update')`);

		await app.click('.settings-button');
		const elsewhere = [await look(), await hasDot()];

		await app.inject(fakeUpdater);
		await app.reload();
		await waitFor('the dot', hasDot);
		await app.click('.settings-button');
		await expect('Обновить до 0.0.10, 38 МБ');
		process.env.SHOTS && await app.shot(path.join(process.env.SHOTS, 'update.png'));
		await app.click('.update-button');
		await waitFor('the download', () => app.run('!!window.asked'));
		await app.run('progress({ percent: 45 })');
		await expect('Загружаю: 45 %');
		await app.run(`fail(new Error('no network'))`);
		await expect('Не получилось');
		await app.click('.update-button');
		await expect('Загружаю: 0 %');
		await app.run('finish()');
		await expect('Обновить до 0.0.10');
		const asked = await app.run('asked');

		await app.run(`localStorage.latest = '0.0.9'`);
		await app.reload();
		await app.click('.settings-button');
		await expect('Проверить обновления');
		await app.click('.update-button');
		await expect('Это последняя версия');

		return [elsewhere.join() === ',false' && asked.version === '0.0.10' && asked.url === 'https://github.com/apk' && !await hasDot(), { elsewhere, asked, seen }];
	}],
	'the gender is named in the language of the interface on both sides of a card': [
		{ 'app-ui-lang': 'en', 'app-topic': 'animals.json' },
		async (app) => {
			const { genders } = JSON.parse(readFileSync(path.join(root, 'src/assets/intl_en.json'), 'utf8'));
			const word = await app.card();
			const { ru, sk } = animals.find(item => item.ru.word === word);
			const front = await app.gender();

			await app.click('.flipcard');
			await sleep(700);
			const back = await app.gender();

			return [front === genders[ru.gender] && back === genders[sk.gender], { word, front, back }];
		}
	],
	'an English word has no gender, a Russian one has': [{ 'app-lang-pair': 'ru-en' }, async (app) => {
		const front = await app.gender();

		await app.click('.flipcard');
		await sleep(700);
		const back = await app.gender();

		return [front && back === null, { front, back }];
	}],
	'the quiz marks right and wrong answers': [{ 'app-lang-pair': 'ru-en', 'app-learn-type': '1' }, async (app) => {
		const right = translate(animalsRuEn, 'ru', 'en', await app.card());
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

/** After the others: the recognition takes the processor from them, and they wait for the page only as long as it needs. */
const heavyChecks = {
	'the site gives the recognition from its folder, the browser keeps it, and it runs': [{}, async (app) => {
		const state = await app.speak(); // the sound of the browser is not a word
		const kept = await app.run(`(async () => {
			const files = await Promise.all((await caches.keys()).map(async name => (await (await caches.open(name)).keys()).map(({ url }) => url)));
			return files.flat().map(url => url.replace(document.baseURI, '')).sort();
		})()`);

		return [
			['silent', 'unknown'].includes(state) && kept.length >= 3 && kept.every(file => file.startsWith('speech/')),
			{ state, kept }
		];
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
const child = spawn(browserPath, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run',
	'--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', 'about:blank'], { stdio: 'ignore' });
const closed = new Promise(resolve => child.once('exit', resolve));
let browser;

try {
	const portFile = path.join(profile, 'DevToolsActivePort');
	const [port, address] = await waitFor('the browser', () => {
		const lines = existsSync(portFile) ? readFileSync(portFile, 'utf8').split('\n') : [];

		return lines.length > 1 && lines;
	});

	browser = await connect(`ws://127.0.0.1:${port}${address}`);
	const run = all => Promise.all(Object.entries(all).filter(([name]) => name.includes(process.env.ONLY ?? '')).map(async ([name, [saved, steps]]) => {
		try {
			const app = await openApp(browser, server.resolvedUrls.local[0], saved);
			const [ok, details] = await steps(app);

			check(name, ok && !app.errors.length, { details, errors: app.errors });
		} catch (error) {
			check(name, false, error.message);
		}
	}));

	await run(checks);
	await run(heavyChecks);
} finally {
	await browser?.send('Browser.close').catch(() => {});
	await Promise.race([closed, sleep(3000)]);
	child.kill();
	await server.close();
	rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}

console.log(failed ? `${failed} failed` : 'ok');
process.exit(failed ? 1 : 0);
