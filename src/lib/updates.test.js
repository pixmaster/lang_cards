import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isNewer, readRelease } from './updates.js';

test('versions are compared by numbers, not by letters', () => {
	assert.ok(isNewer('0.0.100', '0.0.99'));
	assert.ok(isNewer('0.1.0', '0.0.99'));
	assert.ok(isNewer('1.0.0', '0.9.9'));
	assert.ok(!isNewer('0.0.99', '0.0.100'));
	assert.ok(!isNewer('0.9.9', '1.0.0'));
	assert.ok(!isNewer('0.0.41', '0.0.41'));
});

test('of a release only the APK is taken', () => {
	const assets = [
		{ name: 'lang-cards_portable_v0.0.42.exe', size: 104891390, browser_download_url: 'https://github.com/exe' },
		{ name: 'lang-cards_release_v0.0.42.apk', size: 38192585, browser_download_url: 'https://github.com/apk' }
	];

	assert.deepEqual(readRelease({ tag_name: 'v0.0.42', assets }), { version: '0.0.42', url: 'https://github.com/apk', megabytes: 38 });
});

test('a release without an APK is not an update', () => {
	assert.equal(readRelease({ tag_name: 'v0.0.42', assets: [] }), null);
});
