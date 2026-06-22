import concurrently from 'concurrently';
import readline from 'node:readline';

console.log('********** Words editor is starting...');
console.log(
	'\x1b[35m',
	'Please wait until [API] and [UI] have finished starting up',
	'\x1b[0m'
);
console.log('\x1b[93m', 'Press "q" then "Enter" to stop.\n', '\x1b[0m');

const { result, commands } = concurrently(
	[
		{
			command: 'node src_editor/server.js',
			name: 'API',
			prefixColor: 'blue'
		},
		{
			command: 'node node_modules/vite/bin/vite.js --config src_editor/vite.config.js',
			name: 'UI',
			prefixColor: 'green'
		}
	],
	{
		prefix: 'name',
		killOthersOn: ['failure', 'success']
	}
);

let shuttingDown = false;

const shutdown = () => {
	if (shuttingDown) {
		return;
	}
	shuttingDown = true;
	for (const command of commands) {
		command.kill();
	}
};

if (process.stdin.isTTY) {
	const rl = readline.createInterface({ input: process.stdin });

	rl.on('line', (line) => {
		if (line.trim().toLowerCase() === 'q') {
			shutdown();
		}
	});
	result.then(() => rl.close(), () => rl.close());
}

const stopped = () => console.log('\n********** Words editor stopped.');

result.then(stopped, stopped);
