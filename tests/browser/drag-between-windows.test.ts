/**
 * Real drags, with the system's pointer, in a page, its iframe and the window it opened.
 * @module
 */
import { otherSitePage } from './pages.ts';
import { expect, test } from './two-windows.ts';

test.beforeEach(async ({ windows }) => {
	await windows.addCards();
});

for (const { name, from, to, picture } of [
	{ name: 'within the main window', from: 'm1', to: 'm2', picture: 'Main window' },
	{ name: 'within the second window', from: 's1', to: 's2', picture: 'Second window' },
	{
		name: 'from the second window to the main one',
		from: 's1',
		to: 'm2',
		picture: 'Second window'
	},
	{ name: 'from the main window to the second one', from: 'm1', to: 's2', picture: 'Main window' },
	{ name: 'within an iframe', from: 'f1', to: 'f2', picture: 'Iframe' },
	{ name: 'from an iframe to its page', from: 'f1', to: 'm2', picture: 'Iframe' },
	{ name: 'from a page to its iframe', from: 'm2', to: 'f1', picture: 'Main window' },
	{ name: 'from the second window to an iframe', from: 's1', to: 'f2', picture: 'Second window' }
]) {
	test(`drags ${name}`, async ({ windows }) => {
		await windows.lift(from);
		await windows.moveToCard(to);
		await windows.waitForLast(`over ${to}`);
		windows.release();
		await windows.waitFor(`drop on ${to}`);

		// a fast pointer goes from one card to the other with no move between them
		const events = (await windows.takeEvents()).filter((event) => event !== 'over nothing');
		expect(events).toEqual([
			`picture in ${picture}`,
			`start ${from}`,
			`over ${to}`,
			`drop on ${to}`
		]);
	});
}

test('drags to the other window and back', async ({ windows }) => {
	await windows.lift('s1');
	await windows.moveToCard('m2');
	await windows.waitForLast('over m2');
	await windows.moveToCard('s2');
	await windows.waitForLast('over s2');
	windows.release();
	await windows.waitFor('drop on s2');
});

test('ends a drag dropped on nothing in the other window, and starts the next one', async ({
	windows
}) => {
	await windows.lift('m1');
	await windows.moveToCard('s2');
	await windows.waitForLast('over s2');
	await windows.moveTo('second', { x: 350, y: 320 });
	await windows.waitForLast('over nothing');
	windows.release();
	await windows.waitFor('drop on nothing');
	await windows.takeEvents();

	await windows.lift('s1');
	await windows.moveToCard('m1');
	await windows.waitForLast('over m1');
	windows.release();
	await windows.waitFor('drop on m1');
});

test('starts a drag from an iframe after a drop in it', async ({ windows }) => {
	// WebKit on Linux leaves the window of the drag's picture on the screen, where it takes the mouse:
	// under the pointer with the cards' own picture, beside the cards with the browser's
	await windows.evaluate(() => {
		window.hasPicture = false;
	});
	await windows.lift('m2');
	await windows.moveToCard('f1');
	await windows.waitForLast('over f1');
	windows.release();
	await windows.waitFor('drop on f1');

	await windows.lift('f1');
	await windows.moveToCard('m2');
	await windows.waitForLast('over m2');
	windows.release();
	await windows.waitFor('drop on m2');
});

for (const { name, card, close } of [
	{ name: 'window', card: 's1', close: () => window.second.close() },
	{ name: 'iframe', card: 'f1', close: () => window.iframe.remove() }
]) {
	test(`ends the drag when the ${name} it started from closes, and starts the next one`, async ({
		windows
	}) => {
		await windows.lift(card);
		await windows.moveToCard('m2');
		await windows.waitForLast('over m2');
		await windows.takeEvents();

		await windows.evaluate(close);
		await windows.waitFor('drop on nothing');
		expect(await windows.takeEvents()).toEqual(['over nothing', 'drop on nothing']);
		windows.release();

		await windows.lift('m1');
		await windows.moveToCard('m2');
		await windows.waitForLast('over m2');
		windows.release();
		await windows.waitFor('drop on m2');
	});

	test(`goes on with the drag when the ${name} under the pointer closes`, async ({
		browserName,
		windows
	}) => {
		await windows.lift('m1');
		await windows.moveToCard(card);
		await windows.waitForLast(`over ${card}`);

		await windows.evaluate(close);
		expect(await windows.hasEvent('drop on nothing')).toBe(false);
		await windows.moveToCard('m2');
		await windows.waitForLast('over m2');
		windows.release();
		// Firefox on macOS can lose a drop made just after a window closed, even with no library: the
		// drag leaves the page for a moment, and nothing tells when
		if (name === 'window' && browserName === 'firefox' && process.platform === 'darwin') {
			await windows.waitUntil(() => window.events.some((event) => event.startsWith('drop on')));
		} else {
			await windows.waitFor('drop on m2');
		}
	});
}

test('cancels the drag with Escape over the other window', async ({ browserName, windows }) => {
	test.skip(
		browserName === 'webkit' && process.platform === 'linux',
		'WebKit reads the key from the window that has the focus, and a screen with no window manager gives it to none'
	);
	await windows.lift('m1');
	await windows.moveToCard('s2');
	await windows.waitForLast('over s2');
	await windows.takeEvents();
	windows.pressEscape();
	await windows.waitFor('drop on nothing');
	expect(await windows.takeEvents()).toEqual(['over nothing', 'drop on nothing']);
	windows.release();
});

test('leaves nothing hovered where the drag started, once dropped in the other window', async ({
	windows
}) => {
	await windows.lift('s1');
	await windows.moveToCard('m2');
	await windows.waitForLast('over m2');
	windows.release();
	await windows.waitFor('drop on m2');
	await expect
		.poll(() => windows.evaluate(() => window.second.document.querySelector('#s1:hover')))
		.toBeNull();

	// the pointer comes back: the window is as before the drag
	await windows.moveToCard('s1');
	await windows.waitUntil(() => {
		const { body } = window.second.document;
		return body.querySelector('#s1:hover') != null && body.children.length === 2;
	});
});

test('scrolls the list the pointer is in, and no more the one of the window it left', async ({
	windows
}) => {
	const place = { x: 320, y: 130, width: 100, height: 180 };
	await windows.addList('main', place);
	await windows.addList('second', place);
	// 35 pixels from the bottom: ours scrolls there, and the browsers' own scrolling starts closer
	const nearBottom = { x: 370, y: 275 };
	const isScrolled = () => document.querySelector('#list')!.scrollTop > 0;
	const isSecondScrolled = (from: number) =>
		window.second.document.querySelector('#list')!.scrollTop > from;
	const getScroll = () => document.querySelector('#list')!.scrollTop;

	await windows.lift('m1');
	await windows.moveTo('main', nearBottom);
	await windows.waitUntil(isScrolled);

	await windows.moveTo('second', nearBottom);
	await windows.waitUntil(isSecondScrolled, 0);
	const left = await windows.evaluate(getScroll);
	await windows.waitUntil(isSecondScrolled, 200);
	expect(await windows.evaluate(getScroll)).toBe(left);

	await windows.moveTo('main', nearBottom);
	await windows.waitUntil((from) => document.querySelector('#list')!.scrollTop > from, left);
	windows.release();
	await windows.waitFor('drop on nothing');
});

test('goes on scrolling in an iframe reloaded under the pointer', async ({ windows }) => {
	const place = { x: 255, y: 10, width: 40, height: 120 };
	const isScrolled = () =>
		(window.iframe.contentDocument?.querySelector('#list')?.scrollTop ?? 0) > 0;
	await windows.addList('iframe', place);
	await windows.lift('m1');
	// 25 pixels from the bottom of the list
	await windows.moveTo('main', { x: 275, y: 285 });
	await windows.waitUntil(isScrolled);

	await windows.evaluate(async () => {
		const { iframe } = window;
		const loaded = new Promise((resolve) => iframe.addEventListener('load', resolve));
		iframe.contentWindow?.location.reload();
		await loaded;
	});
	await windows.addList('iframe', place);
	await windows.waitUntil(isScrolled);
	windows.release();
	await windows.waitFor('drop on nothing');
});

test('scrolls in the page, and in the next drag, after its iframe went to another site', async ({
	windows
}) => {
	const errors: string[] = [];
	windows.page.on('pageerror', ({ message }) => errors.push(message));
	const isScrolled = (from: number) => document.querySelector('#list')!.scrollTop > from;
	await windows.addList('main', { x: 320, y: 130, width: 100, height: 180 });
	await windows.addList('iframe', { x: 255, y: 10, width: 40, height: 120 });
	await windows.lift('m1');
	await windows.moveTo('main', { x: 275, y: 285 });
	await windows.waitUntil(
		() => (window.iframe.contentDocument?.querySelector('#list')?.scrollTop ?? 0) > 0
	);

	await windows.evaluate(async (url) => {
		const { iframe } = window;
		const loaded = new Promise((resolve) => iframe.addEventListener('load', resolve));
		iframe.src = url;
		await loaded;
	}, otherSitePage);
	await windows.moveTo('main', { x: 370, y: 275 });
	await windows.waitUntil(isScrolled, 0);
	windows.release();
	await windows.waitFor('drop on nothing');
	await windows.takeEvents();

	const left = await windows.evaluate(() => document.querySelector('#list')!.scrollTop);
	await windows.lift('m1');
	await windows.moveTo('main', { x: 370, y: 275 });
	await windows.waitUntil(isScrolled, left);
	windows.release();
	await windows.waitFor('drop on nothing');
	expect(errors).toEqual([]);
});

test('drags selected text from the second window to the main one', async ({ windows }) => {
	// before the text is selected, as a click clears the selection
	await windows.activate('second');
	await windows.evaluate(() => {
		const { dropTargetForTextSelection, monitorForTextSelection } = window.library;
		const text = window.second.document.createElement('p');
		text.textContent = 'Some words';
		text.style.cssText = 'position: absolute; margin: 0; left: 50px; top: 200px; font-size: 40px;';
		window.second.document.body.append(text);
		window.second.getSelection()?.selectAllChildren(text);
		monitorForTextSelection({ onDragStart: () => window.events.push('start text') });
		dropTargetForTextSelection({
			element: document.querySelector('#m2') as HTMLElement,
			onDragEnter: () => window.events.push('text over m2'),
			onDrop: ({ source }) => window.events.push(`text ${source.plain}`)
		});
	});

	await windows.pull('second', { x: 100, y: 225 }, 'start text');
	// Chromium ends a drag of text that leaves its window before it moved in it
	await windows.moveTo('second', { x: 350, y: 320 });
	await windows.waitForLast('start text');
	await windows.moveToCard('m2');
	await windows.waitForLast('text over m2');
	windows.release();
	await windows.waitFor('text Some words');
});
