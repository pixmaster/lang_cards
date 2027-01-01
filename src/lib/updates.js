// Is there a newer version on GitHub. Without Preact and Android. Tests: updates.test.js.

const LATEST_RELEASE = 'https://api.github.com/repos/pixmaster/lang_cards/releases/latest';

/** By numbers: 0.0.100 is newer than 0.0.99. */
export const isNewer = (version, than) => {
	const [left, right] = [version, than].map(text => text.split('.').map(Number));
	const index = left.findIndex((number, i) => number !== right[i]);

	return index >= 0 && left[index] > right[index];
};

/** What the app needs to know about a release, or null: the files are added by hand, and there may be no APK yet. */
export const readRelease = ({ tag_name: tag, assets }) => {
	const apk = assets.find(({ name }) => name.endsWith('.apk'));

	return apk ? { version: tag.replace(/^v/, ''), url: apk.browser_download_url, megabytes: Math.round(apk.size / 1e6) } : null;
};

/** The latest release if it is newer than the installed version, otherwise null. */
export const findUpdate = async (installed) => {
	const response = await fetch(LATEST_RELEASE);

	if (!response.ok) {
		throw new Error(`GitHub answered ${response.status}`);
	}
	const release = readRelease(await response.json());

	return release && isNewer(release.version, installed) ? release : null;
};
