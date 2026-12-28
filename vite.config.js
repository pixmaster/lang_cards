import path from 'node:path';
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

export default defineConfig({
	base: './', // GitHub Pages serves the app from a subfolder, /lang_cards/
	plugins: [preact()],
	server: {
		host: 'localhost',
		port: 3005
	},
	resolve: {
		alias: {
			'@': `${path.resolve(process.cwd(), 'src')}`,
			'@components': `${path.resolve(process.cwd(), 'src/components')}`,
			'@assets': `${path.resolve(process.cwd(), 'src/assets')}`
		},
		extensions: ['.js', '.jsx', '.json']
	}

});
