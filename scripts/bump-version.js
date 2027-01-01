// Raises the patch version on every commit: .husky/pre-commit calls it, and release.js before the build.
//   node ./scripts/bump-version.js
// It counts from the version of the last commit, so a second call before the same commit changes nothing. To raise minor or
// major, run `npm version minor --no-git-tag-version` and stage package.json: a version higher than the committed one is kept.
// Changes only the lines with the version, in the files and in the index, so that other unstaged edits stay out of the commit.
/* eslint-disable no-console */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

process.chdir(path.join(import.meta.dirname, '..'));

// The name before the version tells the version of the app from those of the libraries.
const versionLine = /("name": "lang-cards",\s+(?:"private": true,\s+)?"version": ")(\d+)\.(\d+)\.(\d+)(?=")/g;
// How many times the version is in each file.
const files = { 'package.json': 1, 'package-lock.json': 2 };

const git = (args, input) => execFileSync('git', args, { input, encoding: 'utf8' });

function findVersion(file, text) {
	const found = [...text.matchAll(versionLine)];

	if (found.length !== files[file]) {
		throw new Error(`${file} has the version of the app in ${found.length} places, not in ${files[file]}`);
	}

	return found[0].slice(2).map(Number);
}

const [major, minor, patch] = findVersion('package.json', git(['show', 'HEAD:package.json']));
const staged = findVersion('package.json', git(['show', ':package.json']));
const isHigher = (staged[0] - major || staged[1] - minor || staged[2] - patch) > 0;
const version = (isHigher ? staged : [major, minor, patch + 1]).join('.');

function update(file, text) {
	findVersion(file, text);

	return text.replace(versionLine, (_, before) => before + version);
}

// First all the new texts, then writing: an error in one file must not leave the other one changed.
const updated = Object.keys(files).map(file => ({
	file,
	inIndex: update(file, git(['show', `:${file}`])),
	inFolder: update(file, readFileSync(file, 'utf8'))
}));

for (const { file, inIndex, inFolder } of updated) {
	const blob = git(['hash-object', '-w', '--stdin'], inIndex).trim();

	git(['update-index', '--cacheinfo', `100644,${blob},${file}`]);
	writeFileSync(file, inFolder);
}
console.log(`version ${version}`);
