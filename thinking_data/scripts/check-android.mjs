// Checks the release APK in the emulator: start, an answer, "Back" with and without an open list of topics, a phone held sideways, the
// system bars. Takes about two minutes, a third of it to start the emulator.
//   npm run android:build
//   node thinking_data/scripts/check-android.mjs [AVD name]
// APK=file checks another build.
// Starts its own emulator without a window and with -read-only: nothing is left in the AVD, and a connected phone is
// not touched. Screenshots: dist-check/android-*.png; the color of the icons in the status bar is seen only there.
/* eslint-disable no-console */
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const root = path.join(import.meta.dirname, '../..');
const read = file => readFileSync(path.join(root, file), 'utf8');
const { name, version } = JSON.parse(read('package.json'));
const { appId } = JSON.parse(read('capacitor.config.json'));
const apk = process.env.APK ?? path.join(root, `release/${name}_release_v${version}.apk`);
const out = path.join(root, 'dist-check');
const sdk = process.env.ANDROID_HOME ?? read('android/local.properties').match(/^sdk\.dir=(.*)$/m)[1].trim().replace(/\\(.)/g, '$1');
const PORT = 5584; // not the usual 5554, so as not to meet an emulator that is already open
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

/** Texts on the screen with their borders. */
const texts = () => {
	shell('uiautomator', 'dump', '/sdcard/ui.xml');

	return [...shell('cat', '/sdcard/ui.xml').matchAll(/ text="([^"]+)".*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/g)]
		.map(([, text, left, top, right, bottom]) => ({ text, left: +left, top: +top, right: +right, bottom: +bottom }));
};
const find = text => waitFor(`"${text}"`, 15, () => texts().find(item => item.text.includes(text)));
const isShown = text => texts().some(item => item.text.includes(text));
const tap = ({ left, top, right, bottom }) => shell('input', 'tap', `${(left + right) >> 1}`, `${(top + bottom) >> 1}`);
const back = async () => {
	shell('input', 'keyevent', '4');
	await sleep(1500);
};
const isOnTop = () => shell('dumpsys', 'activity', 'activities').split('\n').some(line => line.includes('topResumedActivity') && line.includes(appId));
const screenshot = file => writeFileSync(path.join(out, `android-${file}.png`), adb('exec-out', 'screencap', '-p'));
const start = () => shell('am', 'start', '-W', '-n', `${appId}/.MainActivity`);

const avd = process.argv[2] ?? execFileSync(emulatorPath, ['-list-avds']).toString().trim().split(/\r?\n/).at(-1);

mkdirSync(out, { recursive: true });
console.log(`     ${path.basename(apk)} in ${avd}`);
const emulator = spawn(emulatorPath, ['-avd', avd, '-port', `${PORT}`, '-read-only', '-no-window', '-no-audio', '-no-boot-anim', '-no-snapshot-save'], { stdio: 'ignore' });

try {
	await waitFor('the emulator', 120, () => shell('getprop', 'sys.boot_completed') === '1');
	try {
		adb('uninstall', appId); // a copy signed with another key would not let this one in
	} catch {
		// it was not there
	}
	adb('install', apk);
	start();
	await find('Дальше');
	screenshot('upright');
	check('the app starts', isOnTop());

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
		// The system bar at the bottom is 24dp high.
		const limit = height - 24 * Number(shell('wm', 'density').match(/\d+/)[0]) / 160;

		screenshot(`sideways-${mode}`);
		check(`the ${mode} fit on a phone held sideways`, button.bottom <= limit && button.right <= width, { button, width, limit });
	}

	const crashes = adb('logcat', '-d', '-b', 'crash').toString().split('\n').filter(line => line.includes(appId));

	check('no crashes', !crashes.length, crashes.slice(0, 3));
} catch (error) {
	check('the check itself', false, error.message);
	try {
		screenshot('error');
		console.log(`     on the screen, see android-error.png: ${texts().map(item => item.text).join(' | ')}`);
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
