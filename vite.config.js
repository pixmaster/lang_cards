import { cpSync, existsSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

const src = path.resolve(process.cwd(), 'src');

/** The app on a phone has the speech recognition inside and does not need the network for it. */
const speechFiles = {
	name: 'speech-files',
	writeBundle: ({ dir }) => {
		if (!existsSync('speech')) {
			throw new Error('There is no speech/: run "npm run speech:get"');
		}
		cpSync('speech', path.join(dir, 'speech'), { recursive: true });
	}
};

export default defineConfig(({ command, mode }) => {
	const android = mode === 'android';
	// Checking words said aloud is a prototype: only with `npm start` and on Android.
	const withSpeech = command === 'serve' || android;

	return {
		base: './', // GitHub Pages serves the app from a subfolder, /lang_cards/
		plugins: [preact(), android && speechFiles],
		server: {
			host: 'localhost',
			port: 3005
		},
		resolve: {
			alias: {
				...(!withSpeech && { '@components/SpeakButton': `${src}/components/SpeakButton/none.js` }),
				'@': src,
				'@components': `${src}/components`,
				'@assets': `${src}/assets`
			},
			extensions: ['.js', '.jsx', '.json']
		}
	};
});
