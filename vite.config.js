import { cpSync, existsSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

const src = path.resolve(process.cwd(), 'src');

/** Every build has the speech recognition inside. The apps do not need the network for it, and the site takes it from its own folder. */
const speechFiles = {
	name: 'speech-files',
	apply: 'build',
	writeBundle: ({ dir }) => {
		if (!existsSync('speech')) {
			throw new Error('There is no speech/: run "npm run speech:get"');
		}
		cpSync('speech', path.join(dir, 'speech'), { recursive: true });
	}
};

export default defineConfig({
	base: './', // GitHub Pages serves the app from a subfolder, /lang_cards/
	plugins: [preact(), speechFiles],
	server: {
		host: 'localhost',
		port: 3005
	},
	resolve: {
		alias: {
			'@': src,
			'@components': `${src}/components`,
			'@assets': `${src}/assets`
		},
		extensions: ['.js', '.jsx', '.json']
	}
});
