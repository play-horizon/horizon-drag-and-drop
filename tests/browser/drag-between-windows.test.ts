/**
 * Real drags, with the system's pointer, in a page, its iframe and the window it opened.
 * @module
 */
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
		await windows.release();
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
	await windows.release();
	await windows.waitFor('drop on s2');
});

test('ends a drag dropped on nothing in the other window, and starts the next one', async ({
	windows
}) => {
	await windows.lift('m1');
	await windows.moveToCard('s2');
	await windows.waitForLast('over s2');
	await windows.moveTo('second', { x: 450, y: 400 });
	await windows.waitForLast('over nothing');
	await windows.release();
	await windows.waitFor('drop on nothing');
	await windows.takeEvents();

	await windows.lift('s1');
	await windows.moveToCard('m1');
	await windows.waitForLast('over m1');
	await windows.release();
	await windows.waitFor('drop on m1');
});

test('starts a drag from an iframe after a drop in it', async ({ page, windows }) => {
	// WebKit can stop hearing the mouse where a drag with a picture of its own was dropped in an
	// iframe, in a page without the library too
	await page.evaluate(() => {
		window.hasPicture = false;
	});
	await windows.lift('m2');
	await windows.moveToCard('f1');
	await windows.waitForLast('over f1');
	await windows.release();
	await windows.waitFor('drop on f1');

	await windows.lift('f1');
	await windows.moveToCard('m2');
	await windows.waitForLast('over m2');
	await windows.release();
	await windows.waitFor('drop on m2');
});

for (const { name, card, close } of [
	{ name: 'window', card: 's1', close: () => window.second.close() },
	{ name: 'iframe', card: 'f1', close: () => window.iframe.remove() }
]) {
	test(`ends the drag when the ${name} it started from closes, and starts the next one`, async ({
		page,
		windows
	}) => {
		await windows.lift(card);
		await windows.moveToCard('m2');
		await windows.waitForLast('over m2');
		await windows.takeEvents();

		await page.evaluate(close);
		await windows.waitFor('drop on nothing');
		expect(await windows.takeEvents()).toEqual(['over nothing', 'drop on nothing']);
		await windows.release();

		await windows.lift('m1');
		await windows.moveToCard('m2');
		await windows.waitForLast('over m2');
		await windows.release();
		await windows.waitFor('drop on m2');
	});

	test(`goes on with the drag when the ${name} under the pointer closes`, async ({
		page,
		windows
	}) => {
		await windows.lift('m1');
		await windows.moveToCard(card);
		await windows.waitForLast(`over ${card}`);

		await page.evaluate(close);
		expect(await windows.hasEvent('drop on nothing')).toBe(false);
		await windows.moveToCard('m2');
		await windows.waitForLast('over m2');
		await windows.release();
		await windows.waitFor('drop on m2');
	});
}

test('cancels the drag with Escape over the other window', async ({ browserName, windows }) => {
	test.skip(
		browserName === 'webkit',
		'WebKit reads the key from the window that has the focus, and a screen with no window manager gives it to none'
	);
	await windows.lift('m1');
	await windows.moveToCard('s2');
	await windows.waitForLast('over s2');
	await windows.takeEvents();
	await windows.pressEscape();
	await windows.waitFor('drop on nothing');
	expect(await windows.takeEvents()).toEqual(['over nothing', 'drop on nothing']);
	await windows.release();
});

test('leaves nothing hovered where the drag started, once dropped in the other window', async ({
	page,
	windows
}) => {
	await windows.lift('s1');
	await windows.moveToCard('m2');
	await windows.waitForLast('over m2');
	await windows.release();
	await windows.waitFor('drop on m2');
	await expect
		.poll(() => page.evaluate(() => window.second.document.querySelector('#s1:hover')))
		.toBeNull();

	// the pointer comes back: the window is as before the drag
	await windows.moveToCard('s1');
	await windows.holdUntil(() => window.second.document.querySelector('#s1:hover') != null);
	expect(await page.evaluate(() => window.second.document.body.children.length)).toBe(2);
});

test('drags selected text from the second window to the main one', async ({ page, windows }) => {
	await page.evaluate(() => {
		const { dropTargetForTextSelection, monitorForTextSelection } = window.library;
		const text = window.second.document.createElement('p');
		text.textContent = 'Some words';
		text.style.cssText = 'position: absolute; margin: 0; left: 100px; top: 350px; font-size: 40px;';
		window.second.document.body.append(text);
		window.second.getSelection()?.selectAllChildren(text);
		monitorForTextSelection({ onDragStart: () => window.events.push('start text') });
		dropTargetForTextSelection({
			element: document.querySelector('#m2') as HTMLElement,
			onDragEnter: () => window.events.push('text over m2'),
			onDrop: ({ source }) => window.events.push(`text ${source.plain}`)
		});
	});

	await windows.pull('second', { x: 150, y: 375 }, 'start text');
	// Chromium ends a drag of text that leaves its window before it moved in it
	await windows.moveTo('second', { x: 450, y: 400 });
	await windows.waitForLast('start text');
	await windows.moveToCard('m2');
	await windows.waitForLast('text over m2');
	await windows.release();
	await windows.waitFor('text Some words');
});
