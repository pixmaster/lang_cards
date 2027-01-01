// Release: npm run release, on Windows. Builds everything into release/, updates site/, commits and adds the tag v<version>.
// The files, the commit and the tag have the same version:
// - All changes in the folder go into the commit "release <version>", except what .gitignore names. Without changes the commit
//   has only the version and site/. The version is raised before the build by bump-version.js; the commit hook then keeps it.
// - The commit goes into the current branch, master too.
// Nothing is pushed. After a failure, fix the cause and run it again: the version is not raised twice.
/* eslint-disable no-console */
import { execFileSync, execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

process.chdir(path.join(import.meta.dirname, '..'));

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trimEnd();
const getVersion = () => JSON.parse(readFileSync('package.json', 'utf8')).version;

function stop(message) {
	console.error(`\nNot released: ${message}`);
	process.exit(1);
}

function run(command) {
	try {
		execSync(command, { stdio: 'inherit' });
	} catch {
		stop(`there is no commit and no tag, because this failed: ${command}`);
	}
}

const changes = git('status', '--porcelain');

if (!changes && git('tag', '--points-at', 'HEAD', '--list', `v${getVersion()}`)) {
	stop(`the last commit is the release ${getVersion()} already, and there are no changes.`);
}
console.log(changes ? `These changes go into the release commit:\n${changes}\n` : 'No changes: the commit will have only the version and site/.\n');
git('add', '--all');
run('node ./scripts/bump-version.js');

const version = getVersion();
const tag = `v${version}`;

if (git('tag', '--list', tag)) {
	stop(`the tag ${tag} is on another commit already. Merge that release, or stage a higher version: see bump-version.js.`);
}

const branch = git('branch', '--show-current'); // empty on a detached HEAD
const head = git('rev-parse', 'HEAD');
const staged = git('write-tree');

run('node ./scripts/to-release.js clean');
run('npm run build');
run('node ./scripts/to-release.js web');
run('npm run electron:build');
run('npm run android:build');

// The second column is what has changed since `git add`, that is, during the build.
const edited = git('status', '--porcelain').split('\n').filter(line => line && line[1] !== ' ');

if (edited.length) {
	stop(`these files changed during the build, so it may differ from the commit:\n${edited.join('\n')}`);
}
if (git('branch', '--show-current') !== branch || git('rev-parse', 'HEAD') !== head || git('write-tree') !== staged) {
	stop('the branch was switched, or something was committed or staged during the build, so it may differ from the commit.');
}

run('node ./scripts/to-release.js site');
git('add', 'site');
run(`git commit -m "release ${version}"`);
git('tag', '--annotate', tag, '--message', `Release ${tag}`);

console.log(`\nReleased ${version}: the files are in release/, the tag is ${tag}. To publish:`);
console.log(`  git push -u origin ${[branch, tag].filter(Boolean).join(' ')}`);
if (branch === 'master') {
	console.log('GitHub Pages updates the site after the push.');
} else {
	console.log('GitHub Pages updates the site when this gets into master. Use a merge commit: after a squash the tag would not be in master.');
}
