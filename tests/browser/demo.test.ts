/**
 * The demo's page, as it is built for GitHub Pages: each example, by dragging and with the keyboard.
 * Playwright's own pointer starts these drags. It stays in one window: drag-between-windows.test.ts
 * has the drags from one to another.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';

import { demoPage } from '../../playwright.config.ts';

// the whole page: scrolling to a target after the press would keep the drag from starting
test.use({ viewport: { width: 1280, height: 1000 } });

test.beforeEach(async ({ page }) => {
	await page.goto(demoPage);
});

test('reorders the list', async ({ page }) => {
	const items = page.locator('#list').getByRole('option');
	await drag(items.nth(0), items.nth(2), 'bottom');
	await expect(items).toHaveText(['Bananas', 'Cherries', 'Apples', 'Grapes', 'Oranges']);

	await items.nth(2).press('ArrowUp');
	await expect(items).toHaveText(['Bananas', 'Apples', 'Cherries', 'Grapes', 'Oranges']);
	await expect(items.nth(1)).toBeFocused();
});

test('moves a card to the other column', async ({ page }) => {
	const toDo = page.locator('#to-do li');
	const done = page.locator('#done li');
	await drag(toDo.nth(1), done.nth(0), 'top');
	await expect(toDo).toHaveCount(9);
	await expect(done).toHaveText(['Call the plumber', 'Fix the door']);
	await expect(page.locator('.over, [data-edge], .dragged')).toHaveCount(0);

	await expect(page.getByRole('status')).toHaveText('Call the plumber moved to Done, 1 of 2.');

	await done.nth(0).press('ArrowLeft');
	await done.nth(0).press('ArrowLeft');
	await expect(done).toHaveCount(0);
	await drag(toDo.nth(0), page.locator('#done'), 'bottom');
	await expect(done).toHaveCount(1);
});

test('scrolls a column while a card is near its bottom', async ({ page }) => {
	const column = page.locator('#to-do');
	const last = column.locator('li').last();
	await expect(last).not.toBeInViewport();
	const box = (await column.boundingBox())!;
	const x = box.x + 100;

	await page.mouse.move(x, box.y + 25);
	await page.mouse.down();
	await page.mouse.move(x, box.y + 100, { steps: 5 });
	await page.mouse.move(x, box.y + box.height - 25, { steps: 5 });
	await expect(last).toBeInViewport({ ratio: 1 });
	await page.mouse.up();

	// it stays scrolled, at the card that was dropped
	await expect(last).toBeInViewport({ ratio: 1 });
	await expect(column.locator('li').first()).toHaveText('Call the plumber');
});

test('moves an item of the tree', async ({ page }) => {
	const items = page.getByRole('treeitem');
	await drag(items.filter({ hasText: 'Music' }), items.filter({ hasText: 'Letters' }), 'top');
	await expect(items.nth(1)).toHaveText('Music');
	await expect(items.nth(1)).toHaveAttribute('aria-level', '2');

	await items.nth(1).press('ArrowLeft');
	await expect(items.nth(3)).toHaveText('Music');
	await expect(items.nth(3)).toHaveAttribute('aria-level', '1');
	await expect(items.nth(3)).toBeFocused();
});

test('opens a column in a window, and puts it back', async ({ page }) => {
	await page.getByLabel('Theme').selectOption('dark');
	const opened = page.waitForEvent('popup');
	await page.getByRole('button', { name: 'Open in a window' }).click();
	const popup = await opened;
	const done = popup.locator('#done li');
	await expect(done).toHaveText(['Fix the door']);
	await expect(done).toHaveAccessibleDescription(
		'Drag an item, or focus it and press the arrow keys.'
	);
	await expect(popup.locator('html')).toHaveAttribute('data-theme', 'dark');
	await expect(page.locator('#done')).toHaveCount(0);

	await page.locator('#to-do li').nth(0).press('ArrowRight');
	await expect(done).toHaveText(['Buy paint', 'Fix the door']);
	// Playwright makes every page believe it has the focus
	await page.evaluate(() => (document.hasFocus = () => false));
	await drag(done.nth(0), done.nth(1), 'bottom');
	await expect(done).toHaveText(['Fix the door', 'Buy paint']);
	await expect(popup.getByRole('status')).toHaveText('Buy paint moved to Done, 2 of 2.');

	await expect(popup.getByRole('button', { name: 'Put back' })).toBeVisible();
	await closeWith(popup, () => document.querySelector<HTMLElement>('#move-panel')?.click());
	await expect(page.locator('#done li')).toHaveText(['Fix the door', 'Buy paint']);
	await expect(page.getByRole('button', { name: 'Open in a window' })).toBeVisible();
});

test('keeps the focus in its window when a key moves an item to the other one', async ({
	page
}) => {
	const opened = page.waitForEvent('popup');
	await page.getByRole('button', { name: 'Open in a window' }).click();
	const done = (await opened).locator('#done li');
	const toDo = page.locator('#to-do li');
	await expect(done).toHaveCount(1);

	await toDo.nth(9).press('ArrowRight');
	await expect(done).toHaveCount(2);
	await expect(toDo.nth(8)).toBeFocused();
	await expect(page.getByRole('status')).toHaveText('Charge the camera moved to Done, 2 of 2.');
});

test('opens a single window, and takes the column back when it is reloaded', async ({ page }) => {
	const opened = page.waitForEvent('popup');
	await page.getByRole('button', { name: 'Open in a window' }).dblclick();
	const popup = await opened;
	await expect(popup.locator('#done li')).toHaveCount(1);
	expect(page.context().pages()).toHaveLength(2);

	await closeWith(popup, () => location.reload());
	await expect(page.locator('#done li')).toHaveCount(1);
});

test('lists the files dropped', async ({ page }) => {
	const dataTransfer = await page.evaluateHandle(() => {
		const data = new DataTransfer();
		data.items.add(new File(['Hello'], 'photo.png'));
		return data;
	});
	const zone = page.locator('#drop-zone');
	await zone.dispatchEvent('dragenter', { dataTransfer });
	await zone.dispatchEvent('dragover', { dataTransfer });
	await expect(zone).toHaveClass('over');
	await zone.dispatchEvent('drop', { dataTransfer });
	await expect(page.locator('#files li')).toHaveText(['photo.png, 5 bytes']);
	await expect(zone).not.toHaveClass('over');
});

test('lists the files chosen', async ({ page }) => {
	const chooser = page.waitForEvent('filechooser');
	await page.getByRole('button', { name: 'Choose files' }).click();
	await (
		await chooser
	).setFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('Hello') });
	await expect(page.locator('#files li')).toHaveText(['notes.txt, 5 bytes']);
});

/** Drags an item near the top or the bottom of another element. */
async function drag(item: Locator, target: Locator, side: 'top' | 'bottom'): Promise<void> {
	const box = await target.boundingBox();
	const y = side === 'top' ? 3 : (box?.height ?? 0) - 3;
	await item.dragTo(target, { targetPosition: { x: 100, y }, steps: 5 });
}

/**
 * Runs in a window what closes it, in a task of its own: a click or a call of Playwright's fails when
 * its page closes before it ends.
 */
async function closeWith(popup: Page, close: () => void): Promise<void> {
	const closed = popup.waitForEvent('close');
	await popup.evaluate(`setTimeout(${close.toString()})`);
	await closed;
}
