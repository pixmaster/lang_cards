// Puts a finished build into release/ at the root, with the version in the name. The build commands call it.
//   node ./scripts/to-release.js web|electron|android
//   node ./scripts/to-release.js clean                  empties release/
/* eslint-disable no-console */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';

process.chdir(path.join(import.meta.dirname, '..'));

const { name, version } = JSON.parse(readFileSync('package.json', 'utf8'));
const outputs = 'android/app/build/outputs';
// What the build makes, and its name in release/.
const builds = {
	web: [['dist', `${name}_web_v${version}`]],
	electron: [[`electron/dist/${name}_portable_v${version}.exe`, `${name}_portable_v${version}.exe`]],
	android: [
		[`${outputs}/apk/release/${name}_release_v${version}.apk`, `${name}_release_v${version}.apk`], // to install by hand
		[`${outputs}/bundle/release/app-release.aab`, `${name}_release_v${version}.aab`] // for Google Play
	]
};
const target = process.argv[2];

if (target === 'clean') {
	rmSync('release', { recursive: true, force: true });
} else if (builds[target]) {
	for (const [from, file] of builds[target]) {
		const to = `release/${file}`;

		if (!existsSync(from)) {
			throw new Error(`There is no ${from}: the build has not made it`);
		}
		mkdirSync('release', { recursive: true });
		rmSync(to, { recursive: true, force: true });
		cpSync(from, to, { recursive: true });
		console.log(to);
	}
} else {
	throw new Error(`Unknown build "${target}". Use web, electron, android or clean`);
}
