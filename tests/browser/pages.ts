/**
 * The pages of the browser tests, answered from the disk: no server runs. The main page loads the
 * built package and gives its modules to the tests as `window.library`; the others are empty, for
 * the main one to open, in a second window and in an iframe, and fill.
 * @module
 */
import { readFileSync } from 'node:fs';
import type { BrowserContext } from '@playwright/test';

const origin = 'http://drag-and-drop.test';
/** The page that opens the main one: a page can only choose the place of a window it opens. */
export const openerPage = `${origin}/`;
export const mainPage = `${origin}/main`;
export const secondPage = `${origin}/second`;
export const framePage = `${origin}/frame`;
/** A page of another site, which the main one can't read. */
export const otherSitePage = 'http://other-site.test/';

const main = `<!doctype html>
<title>Main window</title>
<script>globalThis.process = { env: { NODE_ENV: 'development' } };</script>
<script type="importmap">{ "imports": { "bind-event-listener": "/bind-event-listener.js" } }</script>
<style>body { margin: 0; }</style>
<body></body>
<script type="module">
	import * as autoScroll from '/dist/auto-scroll/element.js';
	import * as element from '/dist/element/index.js';
	import * as textSelection from '/dist/text-selection/index.js';
	window.library = { ...autoScroll, ...element, ...textSelection };
</script>`;

function getEmptyPage(title: string): string {
	return `<!doctype html>
<title>${title}</title>
<style>body { margin: 0; }</style>
<body></body>`;
}

const pages = new Map([
	[openerPage, getEmptyPage('Opener')],
	[mainPage, main],
	[secondPage, getEmptyPage('Second window')],
	[framePage, getEmptyPage('Iframe')]
]);

/** The dependency, which npm holds as CommonJS only, as a module. */
function getBindEventListener(): string {
	const files = ['bind', 'bind-all', 'index'].map((name) => {
		const path = `../../node_modules/bind-event-listener/dist/${name}.js`;
		const source = readFileSync(new URL(path, import.meta.url), 'utf8');
		return `'./${name}': (exports, require) => {${source}\n}`;
	});
	return `
		const files = {${files.join(',\n')}};
		const require = (name) => {
			const exports = {};
			files[name](exports, require);
			return exports;
		};
		export const { bind, bindAll } = require('./index');`;
}

export async function servePages(context: BrowserContext): Promise<void> {
	await context.route(otherSitePage, (route) =>
		route.fulfill({ contentType: 'text/html', body: getEmptyPage('Other site') })
	);
	await context.route(`${origin}/**`, async (route) => {
		const url = route.request().url();
		const body = pages.get(url);
		if (body) {
			await route.fulfill({ contentType: 'text/html', body });
			return;
		}
		const { pathname } = new URL(url);
		if (pathname === '/bind-event-listener.js') {
			await route.fulfill({ contentType: 'text/javascript', body: getBindEventListener() });
			return;
		}
		if (pathname.startsWith('/dist/')) {
			await route.fulfill({
				contentType: 'text/javascript',
				body: readFileSync(new URL(`../..${pathname}`, import.meta.url), 'utf8')
			});
			return;
		}
		await route.fulfill({ status: 404 });
	});
}
