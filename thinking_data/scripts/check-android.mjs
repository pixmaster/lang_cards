// Checks the release APK in the emulator: start, an answer, "Back" with and without an open list of topics, a phone held sideways, the
// status bar in the light theme, the microphone. An emulator hears only silence, so recognition itself is not checked. Also the
// update: an old version is built, and this script answers it instead of GitHub and gives it the release APK. The download and the
// installer are real, the network is not needed. Takes about three minutes.
//   npm run android:build
//   node thinking_data/scripts/check-android.mjs [AVD name]
// APK=file checks another build. ONLY=update or ONLY=app runs one part, the update takes a minute and a half.
// Starts its own emulator without a window and with -read-only: nothing is left in the AVD, and a connected phone is
// not touched. Screenshots: dist-check/android-*.png.
/* eslint-disable no-console */
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const root = path.join(import.meta.dirname, '../..');
const read = file => readFileSync(path.join(root, file), 'utf8');
const { name, version } = JSON.parse(read('package.json'));
const { appId } = JSON.parse(read('capacitor.config.json'));
const apk = process.env.APK ?? path.join(root, `release/${name}_release_v${version}.apk`);
const out = path.join(root, 'dist-check');
const sdk = process.env.ANDROID_HOME ?? read('android/local.properties').match(/^sdk\.dir=(.*)$/m)[1].trim().replace(/\\(.)/g, '$1');
const PORT = 5582; // not the usual 5554, so as not to meet an emulator that is already open, nor 5584 of voice_dictation
const emulatorPath = path.join(sdk, 'emulator/emulator');
const adb = (...args) => execFileSync(path.join(sdk, 'platform-tools/adb'), ['-s', `emulator-${PORT}`, ...args], { maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'pipe'] });
const shell = (...args) => adb('shell', ...args).toString().trim();

let failed = 0;

const check = (what, ok, details) => {
	failed += ok ? 0 : 1;
	console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : `: ${JSON.stringify(details)}`}`);
};

const waitFor = async (what, seconds, probe) => {
	const end = Date.now() + seconds * 1000;

	while (Date.now() < end) {
		try {
			const value = await probe();

			if (value) {
				return value;
			}
		} catch {
			// adb fails until the emulator is ready
		}
		await sleep(500);
	}
	throw new Error(`Waited too long for ${what}`);
};

const readScreen = () => {
	shell('uiautomator', 'dump', '/sdcard/ui.xml');

	return shell('cat', '/sdcard/ui.xml');
};
/** Texts on the screen with their borders; for a button with an icon, its label. */
const texts = () =>
	[...readScreen().matchAll(/ text="([^"]*)"[^>]*? content-desc="([^"]*)"[^>]*? bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/g)]
		.map(([, text, label, left, top, right, bottom]) => ({ text: text || label, left: +left, top: +top, right: +right, bottom: +bottom }))
		.filter(({ text }) => text);
/** The button of a system dialog that agrees, in any language. */
const findAgree = () => waitFor('the dialog of the system', 30, () => {
	const [, left, top, right, bottom] = readScreen().match(/resource-id="android:id\/button1"[^>]*? bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/) ?? [];

	return left && { left: +left, top: +top, right: +right, bottom: +bottom };
});
const find = text => waitFor(`"${text}"`, 15, () => texts().find(item => item.text.includes(text)));
const isShown = text => texts().some(item => item.text.includes(text));
const tap = ({ left, top, right, bottom }) => shell('input', 'tap', `${(left + right) >> 1}`, `${(top + bottom) >> 1}`);
/** Goes on while the check looks at the screen. */
const hold = ({ left, top, right, bottom }, ms) => {
	const point = [`${(left + right) >> 1}`, `${(top + bottom) >> 1}`];

	spawn(path.join(sdk, 'platform-tools/adb'), ['-s', `emulator-${PORT}`, 'shell', 'input', 'swipe', ...point, ...point, `${ms}`], { stdio: 'ignore' });
};
const back = async () => {
	shell('input', 'keyevent', '4');
	await sleep(1500);
};
const isOnTop = () => shell('dumpsys', 'activity', 'activities').split('\n').some(line => line.includes('topResumedActivity') && line.includes(appId));
/** Are the icons of the status bar dark? The flag is named after the background. The bar at the bottom is not checked: the
 * newest Android chooses its color itself. */
const darkIcons = () => shell('dumpsys', 'window', 'windows').split(/^ {2}Window #/m)
	.some(part => part.includes(`${appId}/`) && /apr=[A-Z_ ]*LIGHT_STATUS_BARS/.test(part));
const screenshot = file => writeFileSync(path.join(out, `android-${file}.png`), adb('exec-out', 'screencap', '-p'));
const crashLines = () => adb('logcat', '-d', '-b', 'crash').toString().split('\n').filter(line => line.includes(appId));
/** What has happened to the app and to the home screen: who came to the front and whose process has ended. */
const events = () => adb('logcat', '-d', '-b', 'events').toString().split('\n')
	.filter(line => line.includes('wm_task_to_front') ||
		(/wm_set_resumed_activity|am_proc_died|am_kill/.test(line) && (line.includes(appId) || line.includes('launcher'))));
const start = () => shell('am', 'start', '-W', '-n', `${appId}/.MainActivity`);

const install = (file) => {
	try {
		adb('uninstall', appId); // a copy signed with another key would not let this one in
	} catch {
		// it was not there
	}
	adb('install', file);
};

const checkApp = async () => {
	install(apk);
	start();
	await find('Дальше');
	screenshot('upright');
	check('the app starts', isOnTop());

	// Fails when the app does not ask for the microphone in its manifest.
	shell('pm', 'grant', appId, 'android.permission.RECORD_AUDIO');
	const microphone = await find('Удерживайте и скажите');

	tap(microphone); // loads the recognition
	await find('Готово');
	hold(microphone, 7000);
	await sleep(2000);
	const held = texts();
	const heldButton = held.find(item => item.text === microphone.text);

	// Android takes a long touch for the wish to select text, and that must not end the recording.
	check('the microphone listens as long as the button is held', held.some(({ text }) => text.includes('Слушаю')));
	check('the button stays under the finger when the text next to it changes', JSON.stringify(heldButton) === JSON.stringify(microphone), { microphone, heldButton });
	check('silence is not an answer', await find('Не слышно'));

	tap(await find('Нажмите'));
	const unknown = await find('Не помню');

	screenshot('answers');
	tap(unknown);
	await find('2 / ');
	tap(await find('Прилагательные: основные'));
	check('an answer is remembered, and the word is offered for review', await find('Повторить сегодня: 1'));
	await back();

	tap(await find('Прилагательные: основные'));
	await find('Дом и квартира');
	screenshot('topics');
	await back();
	check('"Back" closes the list of topics and the app stays', isOnTop() && !isShown('Дом и квартира'), { onTop: isOnTop() });

	const icons = { dark: darkIcons() };

	for (const [name, title] of [['light', 'Светлая'], ['restarted', null], ['dark again', 'Сланец']]) {
		if (title) {
			tap(await find('Настройки'));
			tap(await find(title));
			await sleep(500);
			await back();
		} else {
			shell('am', 'force-stop', appId);
			start();
			await find('Дальше');
			await sleep(500);
		}
		icons[name] = darkIcons();
		screenshot(`theme-${name.replace(' ', '-')}`);
	}
	check('the icons of the status bar are dark only in the light theme, also after a restart',
		Object.entries(icons).every(([name, dark]) => dark === !name.startsWith('dark')), icons);

	await back();
	check('"Back" without an open list leaves the app', !isOnTop());

	// Opened by a command, not by the icon, the app would be closed by "Back", and WebView crashed on every second start.
	start();
	const reopened = [];

	for (let i = 0; i < 4; i++) {
		await sleep(2500);
		reopened.push(isOnTop());
		await back();
		start();
	}
	check('the app opens again after "Back", several times', !reopened.includes(false), reopened);

	shell('settings', 'put', 'system', 'accelerometer_rotation', '0');
	shell('settings', 'put', 'system', 'user_rotation', '1');
	await sleep(3000);
	for (const [mode, name] of [['cards', 'Карточки'], ['quiz', 'Варианты']]) {
		tap(await find(name));
		await sleep(1000);
		const [width, height] = shell('wm', 'size').match(/\d+/g).map(Number).sort((a, b) => b - a);
		const button = await find('Дальше');
		const microphone = await find('Удерживайте и скажите');
		// The system bar at the bottom is 24dp high.
		const limit = height - 24 * Number(shell('wm', 'density').match(/\d+/)[0]) / 160;

		screenshot(`sideways-${mode}`);
		check(`the ${mode} fit on a phone held sideways, with the microphone`, button.bottom <= limit && button.right <= width && microphone.bottom <= button.top, { button, microphone, width, limit });
	}
};

/** Runs in the page before the app: the answer of GitHub about the latest release. */
const fakeGitHub = release => `
	const load = window.fetch;

	window.fetch = (url, options) => (String(url).startsWith('https://api.github.com/') ? Promise.resolve(new Response('${JSON.stringify(release)}')) : load(url, options));
`;

/** Opens the page again with this script in it. Only a build that can be debugged allows that. */
const reloadWith = async (source) => {
	const port = adb('forward', 'tcp:0', `localabstract:webview_devtools_remote_${shell('pidof', appId)}`).toString().trim();
	const [{ webSocketDebuggerUrl }] = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
	const socket = new WebSocket(webSocketDebuggerUrl);
	const send = (id, method, params) => new Promise((resolve) => {
		socket.addEventListener('message', ({ data }) => JSON.parse(data).id === id && resolve());
		socket.send(JSON.stringify({ id, method, params }));
	});

	await new Promise((resolve, reject) => {
		socket.onopen = resolve;
		socket.onerror = () => reject(new Error('No connection to the page'));
	});
	await send(1, 'Page.enable');
	await send(2, 'Page.addScriptToEvaluateOnNewDocument', { source });
	await send(3, 'Page.reload');
	await sleep(3000); // the script is there only as long as the connection
	socket.close();
};

const checkUpdate = async () => {
	const installed = () => shell('dumpsys', 'package', appId).match(/versionName=(\S+)/)[1];
	const { size } = statSync(apk);
	const downloads = [];
	let onDownload;
	// The first time the connection breaks in the middle.
	const server = createServer((request, response) => {
		const part = readFileSync(apk).subarray(0, downloads.length ? size : size >> 1);

		response.writeHead(200, { 'Content-Length': size });
		response.write(part, () => {
			part.length < size ? response.destroy() : response.end();
			downloads.push(part.length);
			onDownload();
		});
	});
	/** Presses the button and waits without adb: its commands would stop the server. */
	const download = async (button) => {
		const done = new Promise((resolve) => {
			onDownload = resolve;
		});

		tap(button);
		await Promise.race([done, sleep(30000)]);
		await sleep(1000);
	};

	await built;
	await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
	try {
		adb('reverse', 'tcp:8099', `tcp:${server.address().port}`);
		install(path.join(root, 'android/app/build/outputs/apk/github/outdated/app-github-outdated.apk'));
		shell('appops', 'set', appId, 'REQUEST_INSTALL_PACKAGES', 'allow'); // otherwise Android asks for it the first time
		shell('pm', 'disable-user', '--user', '0', 'com.android.vending'); // its Play Protect offers to send the app to Google
		start();
		tap(await find('Нажмите'));
		tap(await find('Не помню'));
		await find('2 / ');

		await reloadWith(fakeGitHub({ tag_name: `v${version}`, assets: [{ name: 'app.apk', size, browser_download_url: 'http://localhost:8099/app.apk' }] }));
		tap(await find(`Настройки. Версия ${version}`));
		await download(await find(`Обновить до ${version}`));
		check('a download that broke off is not installed', await find('Не получилось') && installed() === '0.0.1', installed());
		await download(await find('Не получилось'));
		screenshot('update');
		await findAgree();
		await back();
		tap(await find(`Обновить до ${version}`));
		const agree = await findAgree();

		check('after "Cancel" the new version is not downloaded again', downloads.length === 2, downloads);
		tap(agree);
		await waitFor('the new version', 60, () => installed() !== '0.0.1');
		start();
		tap(await find('Прилагательные: основные'));
		check('the app updates itself, and the progress stays', await find('Повторить сегодня: 1'));
	} finally {
		server.close();
	}
};

const avd = process.argv[2] ?? execFileSync(emulatorPath, ['-list-avds']).toString().trim().split(/\r?\n/).at(-1);

mkdirSync(out, { recursive: true });
console.log(`     ${path.basename(apk)} in ${avd}`);
// With 4 GB Android runs out of memory right after the start and closes apps, also the one on the screen.
const emulator = spawn(emulatorPath, ['-avd', avd, '-port', `${PORT}`, '-memory', '6144', '-read-only', '-no-window', '-no-audio', '-no-boot-anim', '-no-snapshot-save'], { stdio: 'ignore' });
// While the emulator starts.
const built = 'update'.includes(process.env.ONLY ?? '') ? new Promise((resolve, reject) => {
	const gradle = spawn('.\\gradlew assembleGithubOutdated --quiet', { cwd: path.join(root, 'android'), shell: true, stdio: ['ignore', 'ignore', 'inherit'] });

	gradle.on('exit', code => (code ? reject(new Error('The old version was not built')) : resolve()));
}) : null;

built?.catch(() => {}); // it is told where the result is needed

try {
	await waitFor('the emulator', 120, () => shell('getprop', 'sys.boot_completed') === '1');
	// The home screen is still loading then, and twice it was over the app in the middle of the check.
	await waitFor('the home screen', 60, () => /topResumedActivity.*launcher/i.test(shell('dumpsys', 'activity', 'activities')));
	await sleep(5000);
	for (const [name, part] of Object.entries({ update: checkUpdate, app: checkApp })) {
		name.includes(process.env.ONLY ?? '') && await part();
	}

	const crashes = crashLines();

	check('no crashes', !crashes.length, crashes.slice(0, 3));
} catch (error) {
	check('the check itself', false, error.message);
	try {
		screenshot('error');
		console.log(`     on the screen, see android-error.png: ${texts().map(item => item.text).join(' | ')}`);
		console.log(`     crashes: ${crashLines().slice(0, 3).join(' | ') || 'none'}`);
		console.log(`     the app ${shell('ps', '-A').includes(appId) ? 'runs' : 'does not run'}; the last events:\n${events().slice(-12).map(line => `       ${line.trim()}`).join('\n')}`);
	} catch {
		// the emulator did not start
	}
} finally {
	try {
		adb('emu', 'kill');
	} catch {
		emulator.kill();
	}
}

console.log(failed ? `${failed} failed` : 'ok');
process.exit(failed ? 1 : 0);
