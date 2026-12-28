import path from 'node:path';
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

const projectRoot = process.cwd();

export default defineConfig({
	root: path.resolve(projectRoot, 'src_editor'),
	plugins: [preact()],
	resolve: {
		alias: {
			'@assets': path.resolve(projectRoot, 'src/assets')
		}
	},
	server: {
		host: 'localhost',
		port: 4317,
		proxy: {
			'/api': 'http://127.0.0.1:4318'
		}
	}
});
