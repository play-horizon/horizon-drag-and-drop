/**
 * The `test` of the browser tests: a page that holds an iframe, and the window it opened, side by
 * side on a hidden screen, with cards to drag in each and the real pointer to drag them.
 * @module
 */
import { type Page, test as base } from '@playwright/test';
import type * as element from '../../src/element/index.ts';
import type * as textSelection from '../../src/text-selection/index.ts';
import type { DragLocation } from '../../src/types.ts';
import { mainPage, servePages } from './pages.ts';
import { openScreen, type Point, type Screen } from './screen.ts';

declare global {
	interface Window {
		library: typeof element & typeof textSelection;
		/** The window the page opened. */
		second: Window;
		/** The iframe at the bottom of the page. */
		iframe: HTMLIFrameElement;
		/** What happened to the drags since the last look, in order. */
		events: string[];
		/** How many times a drag moved. */
		moveCount: number;
		/** Where the pointer was last seen in the window, relative to it. */
		pointer?: Point;
		/** Where it was seen before that. */
		pointerBefore?: Point;
		/** Whether the cards are dragged with a picture of their own. */
		hasPicture: boolean;
	}
}

const secondWindow = { width: 600, height: 500, x: 1400, y: 50 };

/** Where the iframe is in the main window. */
const iframeTop = 400;

/** A drag moves in this many steps, as a hand does: a browser needs a few to start one. */
const steps = 12;

export class TwoWindows {
	readonly page: Page;
	readonly #screen: Screen;
	readonly #origins: Record<'main' | 'second', Point>;
	#position: Point = { x: 0, y: 0 };

	private constructor(page: Page, screen: Screen, origins: Record<'main' | 'second', Point>) {
		this.page = page;
		this.#screen = screen;
		this.#origins = origins;
	}

	static async open(page: Page, screen: Screen): Promise<TwoWindows> {
		await page.goto(mainPage);
		await page.waitForFunction(() => window.library != null);
		await page.evaluate(async (top) => {
			const iframe = document.createElement('iframe');
			iframe.src = '/frame';
			iframe.style.cssText = `position: absolute; left: 0; top: ${top}px; width: 400px;
				height: 300px; border: 0;`;
			document.body.append(iframe);
			await new Promise((resolve) => iframe.addEventListener('load', resolve, { once: true }));
			window.iframe = iframe;
		}, iframeTop);
		await page.evaluate(async ({ width, height }) => {
			const opened = window.open('/second', '', `popup,width=${width},height=${height}`);
			if (!opened) {
				throw new Error('the browser refused to open the second window');
			}
			window.second = opened;
			await new Promise((resolve) => opened.addEventListener('load', resolve, { once: true }));
		}, secondWindow);
		await page.evaluate((top) => {
			const frame = window.iframe.contentWindow as Window;
			for (const [view, owner, offset] of [
				[window, window, 0],
				[frame, window, top],
				[window.second, window.second, 0]
			] as const) {
				view.addEventListener('mousemove', (event) => {
					const { pointer } = owner;
					const x = event.clientX;
					const y = event.clientY + offset;
					// WebKit can tell the same place twice
					if (pointer?.x !== x || pointer.y !== y) {
						owner.pointerBefore = pointer;
						owner.pointer = { x, y };
					}
				});
			}
		}, iframeTop);

		const { width, x, y } = secondWindow;
		while ((await screen.send(`place ${width} ${x} ${y}`)) === 'missing') {
			// the browser hasn't put its window on the screen yet
		}

		return new TwoWindows(page, screen, {
			main: await findOrigin(page, screen, 'main', { x: 300, y: 300 }),
			second: await findOrigin(page, screen, 'second', { x: x + 200, y: y + 250 })
		});
	}

	/** Adds the cards m1 and m2 to the main window, f1 and f2 to its iframe, s1 and s2 to the second window. */
	async addCards(): Promise<void> {
		await this.page.evaluate(() => {
			const { draggable, dropTargetForElements } = window.library;
			const { monitorForElements, monitorForTextSelection } = window.library;
			const { pointerOutsideOfPreview, setCustomNativeDragPreview } = window.library;
			window.events = [];
			window.moveCount = 0;
			window.hasPicture = true;

			function addCard(view: Window, name: string, top: number) {
				const card = view.document.createElement('div');
				card.id = name;
				card.textContent = name;
				card.style.cssText = `position: absolute; left: 100px; top: ${top}px; width: 200px;
					height: 80px; background: orange;`;
				view.document.body.append(card);
				draggable({
					element: card,
					onGenerateDragPreview({ nativeSetDragImage }) {
						if (!window.hasPicture) {
							return;
						}
						setCustomNativeDragPreview({
							nativeSetDragImage,
							getOffset: pointerOutsideOfPreview({ x: '8px', y: '8px' }),
							render({ container }) {
								container.textContent = `Moving ${name}`;
								window.events.push(`picture in ${container.ownerDocument.title}`);
							}
						});
					}
				});
				dropTargetForElements({ element: card, getData: () => ({ name }) });
			}
			addCard(window, 'm1', 50);
			addCard(window, 'm2', 200);
			const frame = window.iframe.contentWindow as Window;
			addCard(frame, 'f1', 50);
			addCard(frame, 'f2', 200);
			addCard(window.second, 's1', 50);
			addCard(window.second, 's2', 200);

			const getNames = (location: DragLocation) =>
				location.dropTargets.map(({ data }) => data.name).join() || 'nothing';
			const countMove = () => {
				window.moveCount++;
			};
			monitorForTextSelection({ onDrag: countMove });
			monitorForElements({
				onDrag: countMove,
				onDragStart: ({ source }) => window.events.push(`start ${source.element.id}`),
				onDropTargetChange: ({ location }) =>
					window.events.push(`over ${getNames(location.current)}`),
				onDrop: ({ location }) => window.events.push(`drop on ${getNames(location.current)}`)
			});
		});
	}

	/**
	 * Waits until the last event is `event`, with the pointer moving a little as a hand does, then
	 * for a few moves more: a browser tells the system what a drop would do from the page's answer to
	 * a first move, and hears of the system's by the next ones.
	 */
	async waitForLast(event: string): Promise<void> {
		await this.#moveUntil(() =>
			this.page.evaluate((expected) => window.events.at(-1) === expected, event)
		);
		const target = (await this.page.evaluate(() => window.moveCount)) + 3;
		await this.#moveUntil(() =>
			this.page.evaluate((expected) => window.moveCount >= expected, target)
		);
	}

	/** Waits until `event` happened, with the pointer moving a little. */
	async waitFor(event: string): Promise<void> {
		await this.#moveUntil(() => this.hasEvent(event));
	}

	/** Moves the pointer a little, back and forth, until `isDone`. */
	async #moveUntil(isDone: () => Promise<boolean>): Promise<void> {
		const { x, y } = this.#position;
		for (let count = 0; !(await isDone()); count++) {
			await this.#screen.send(`move ${x + (count % 2)} ${y}`);
		}
	}

	/** Keeps the pointer where it is, moving a little, until `isDone` is true in the page. */
	async holdUntil(isDone: () => boolean): Promise<void> {
		await this.#moveUntil(() => this.page.evaluate(isDone));
	}

	/** What happened since the last call. */
	async takeEvents(): Promise<string[]> {
		return this.page.evaluate(() => window.events.splice(0));
	}

	/** Moves the pointer straight to a point of a window. */
	async moveTo(name: 'main' | 'second', point: Point): Promise<void> {
		const from = this.#position;
		const origin = this.#origins[name];
		const to = { x: origin.x + point.x, y: origin.y + point.y };
		for (let step = 1; step <= steps; step++) {
			const at = (start: number, end: number) => Math.round(start + ((end - start) * step) / steps);
			await this.#screen.send(`move ${at(from.x, to.x)} ${at(from.y, to.y)}`);
			// an answer of the page between two moves, or the browser may see a single one
			await this.page.evaluate(() => window.events.length);
		}
		this.#position = to;
	}

	/** Moves the pointer to the middle of a card. */
	async moveToCard(card: string): Promise<void> {
		await this.moveTo(...getMiddle(card));
	}

	/** Drags a card until the page knows of it. */
	async lift(card: string): Promise<void> {
		await this.pull(...getMiddle(card), `start ${card}`);
	}

	/** Drags what is at a point of a window until `event` happened. */
	async pull(name: 'main' | 'second', point: Point, event: string): Promise<void> {
		await this.#aim(name, point);
		await this.#screen.send('press');
		const { x, y } = this.#position;
		for (let distance = 0; !(await this.hasEvent(event)); distance = (distance + 2) % 30) {
			await this.#screen.send(`move ${x + distance} ${y}`);
		}
	}

	/**
	 * Moves the pointer to a point of a window, and checks that the page sees it there: a browser can
	 * hear late that its window was moved, and place the pointer wrongly until then.
	 */
	async #aim(name: 'main' | 'second', point: Point): Promise<void> {
		for (let isRight = false; !isRight;) {
			await this.moveTo(name, point);
			const known = this.#origins[name];
			const seen = await findOrigin(this.page, this.#screen, name, this.#position);
			isRight = isClose(seen.x, known.x) && isClose(seen.y, known.y);
			this.#origins[name] = seen;
		}
	}

	async hasEvent(event: string): Promise<boolean> {
		return this.page.evaluate((expected) => window.events.includes(expected), event);
	}

	async release(): Promise<void> {
		await this.#screen.send('release');
	}

	async pressEscape(): Promise<void> {
		await this.#screen.send('escape');
	}
}

/** Whether two positions are the same: a page can start at a fraction of a pixel, which it rounds. */
function isClose(first: number, second: number): boolean {
	return Math.abs(first - second) <= 1;
}

function getMiddle(card: string): ['main' | 'second', Point] {
	const top = card.startsWith('f') ? iframeTop : 0;
	return [
		card.startsWith('s') ? 'second' : 'main',
		{ x: 200, y: top + (card.endsWith('1') ? 90 : 240) }
	];
}

/**
 * Where a window's page is on the screen, to a pixel: the pointer's position there, less the one the
 * page sees. A browser's own `screenX` and `screenY` can't tell, as WebKit's stay at 0.
 *
 * The page can still hear of a place the pointer was in before, so the pointer goes back and forth
 * until the page sees it make the very move it just made.
 */
async function findOrigin(
	page: Page,
	screen: Screen,
	name: 'main' | 'second',
	{ x, y }: Point
): Promise<Point> {
	const inMain = name === 'main';
	await page.evaluate((inMain) => {
		delete (inMain ? window : window.second).pointer;
	}, inMain);
	const start = { x, y };
	const end = { x: x + 8, y: y + 6 };

	for (let isBack = false; ; isBack = !isBack) {
		const [from, to] = isBack ? [end, start] : [start, end];
		await screen.send(`move ${from.x} ${from.y}`);
		await screen.send(`move ${to.x} ${to.y}`);

		// a browser can tell the page of both moves as one: they are then made again, the other way
		for (let look = 0; look < 20; look++) {
			const seen = await page.evaluate((inMain) => {
				const { pointer, pointerBefore } = inMain ? window : window.second;
				return { pointer, pointerBefore };
			}, inMain);
			if (
				seen.pointer &&
				seen.pointerBefore &&
				isClose(seen.pointer.x - seen.pointerBefore.x, to.x - from.x) &&
				isClose(seen.pointer.y - seen.pointerBefore.y, to.y - from.y)
			) {
				return { x: to.x - seen.pointer.x, y: to.y - seen.pointer.y };
			}
		}
	}
}

export const test = base.extend<{ windows: TwoWindows }, { hiddenScreen: Screen }>({
	hiddenScreen: [
		// oxlint-disable-next-line no-empty-pattern -- Playwright reads the fixtures a function uses from it
		async ({}, use) => {
			const screen = await openScreen();
			await use(screen);
			await screen.close();
		},
		{ scope: 'worker' }
	],
	launchOptions: [
		async ({ hiddenScreen, browserName }, use) => {
			await use({
				headless: false,
				env: hiddenScreen.env,
				args: browserName === 'chromium' ? ['--ozone-platform=x11'] : []
			});
		},
		{ scope: 'worker' }
	],
	// the window keeps the size its browser gives it, which its page's content follows
	viewport: null,
	windows: async ({ context, page, hiddenScreen }, use) => {
		await servePages(context);
		await use(await TwoWindows.open(page, hiddenScreen));
	}
});

export { expect } from '@playwright/test';
