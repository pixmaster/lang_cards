// Puts a finished build into release/ at the root, with the version in the name. The build commands call it.
//   node ./scripts/to-release.js web|electron|android
//   node ./scripts/to-release.js clean                  empties release/
//   node ./scripts/to-release.js site                   the web version into site/, which GitHub Pages publishes
/* eslint-disable no-console */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';

process.chdir(path.join(import.meta.dirname, '..'));

const { name, version } = JSON.parse(readFileSync('package.json', 'utf8'));
const outputs = 'android/app/build/outputs';
// What the build makes, and where it goes.
const builds = {
	web: [['dist', `release/${name}_web_v${version}`]],
	site: [[`release/${name}_web_v${version}`, 'site']], // not from dist/: the Android build was the last one there
	electron: [[`electron/dist/${name}_portable_v${version}.exe`, `release/${name}_portable_v${version}.exe`]],
	android: [
		[`${outputs}/apk/github/release/${name}_release_v${version}.apk`, `release/${name}_release_v${version}.apk`], // for GitHub, updates itself
		[`${outputs}/bundle/playRelease/app-play-release.aab`, `release/${name}_release_v${version}.aab`] // for Google Play
	]
};
const target = process.argv[2];

if (target === 'clean') {
	rmSync('release', { recursive: true, force: true });
} else if (builds[target]) {
	for (const [from, to] of builds[target]) {
		if (!existsSync(from)) {
			throw new Error(`There is no ${from}: the build has not made it`);
		}
		mkdirSync(path.dirname(to), { recursive: true });
		rmSync(to, { recursive: true, force: true });
		cpSync(from, to, { recursive: true });
		console.log(to);
	}
} else {
	throw new Error(`Unknown build "${target}". Use web, electron, android, site or clean`);
}
