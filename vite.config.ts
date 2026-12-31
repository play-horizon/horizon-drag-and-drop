/**
 * Vite configuration of the demo (`demo`), built in `build` for GitHub Pages: its paths are
 * relative, as it is served from a folder.
 * @module
 */
import path from 'node:path';
import { defineConfig } from 'vite';

const root = path.join(import.meta.dirname, 'demo');

export default defineConfig({
	root,
	base: './',
	build: {
		outDir: '../build',
		emptyOutDir: true,
		rolldownOptions: {
			input: [path.join(root, 'index.html'), path.join(root, 'window.html')]
		}
	}
});
