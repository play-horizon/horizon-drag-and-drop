/**
 * The `test` of the browser tests: a page that holds an iframe, and the window it opened, with cards
 * to drag in each and the system's pointer to drag them.
 * @module
 */
import { type Page, test as base } from '@playwright/test';
import type * as autoScroll from '../../src/auto-scroll/element.ts';
import type * as element from '../../src/element/index.ts';
import type * as textSelection from '../../src/text-selection/index.ts';
import type { DragLocation } from '../../src/types.ts';
import { printDragEvents, recordDragEvents } from './drag-events.ts';
import { framePage, mainPage, openerPage, secondPage, servePages } from './pages.ts';
import { placeFrontWindow, type Point, type Rectangle, Screen } from './screen.ts';

declare global {
	interface Window {
		library: typeof autoScroll & typeof element & typeof textSelection;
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

type WindowName = 'main' | 'second';

type Layout = {
	places: Record<WindowName, Rectangle>;
	/** Where the cards start in each window. */
	cardsLeft: Record<WindowName, number>;
};

/** A click brings a window to the front, so neither covers the other. */
const sideBySide: Layout = {
	places: {
		main: { x: 0, y: 40, width: 450, height: 400 },
		second: { x: 500, y: 40, width: 450, height: 400 }
	},
	cardsLeft: { main: 0, second: 0 }
};

/**
 * WebKit on Linux opens every window in the corner of the screen, and a click leaves them in their
 * order: the second one covers the left of the main one, whose cards are on its right.
 */
const covered: Layout = {
	places: {
		main: { x: 0, y: 0, width: 950, height: 400 },
		second: { x: 0, y: 0, width: 450, height: 400 }
	},
	cardsLeft: { main: 500, second: 0 }
};

/** Where the iframe starts in the main window, under its cards. */
const iframeTop = 180;

/** A drag moves in this many steps, as a hand does: a browser needs a few to start one. */
const steps = 12;

export class TwoWindows {
	readonly page: Page;
	readonly #screen: Screen;
	readonly #layout: Layout;
	readonly #origins: Record<WindowName, Point>;
	#position: Point = { x: 0, y: 0 };

	private constructor(
		page: Page,
		screen: Screen,
		layout: Layout,
		origins: Record<WindowName, Point>
	) {
		this.page = page;
		this.#screen = screen;
		this.#layout = layout;
		this.#origins = origins;
	}

	/**
	 * Opens the main window from `opener`, then the second one from the main one. The opener's own
	 * window is closed: a browser can bring it to the front late, over the two others.
	 */
	static async open(opener: Page, screen: Screen): Promise<TwoWindows> {
		const isWebKit = opener.context().browser()?.browserType().name() === 'webkit';
		const layout = isWebKit && process.platform === 'linux' ? covered : sideBySide;
		const { places, cardsLeft } = layout;
		await opener.goto(openerPage);
		const page = await openWindow(opener, mainPage, places.main);
		await opener.close();
		await page.waitForFunction(() => window.library != null);
		const second = await openWindow(page, secondPage, places.second);
		await page.evaluate(
			async ({ left, top, framePage }) => {
				const iframe = document.createElement('iframe');
				iframe.src = framePage;
				iframe.style.cssText = `position: absolute; left: ${left}px; top: ${top}px; width: 300px;
					height: 200px; border: 0;`;
				document.body.append(iframe);
				await new Promise((resolve) => iframe.addEventListener('load', resolve, { once: true }));
				window.iframe = iframe;

				for (const [view, owner, x, y] of [
					[window, window, 0, 0],
					[iframe.contentWindow as Window, window, left, top],
					[window.second, window.second, 0, 0]
				] as const) {
					view.addEventListener('mousemove', (event) => {
						const { pointer } = owner;
						const place = { x: event.clientX + x, y: event.clientY + y };
						// WebKit can tell the same place twice
						if (pointer?.x !== place.x || pointer.y !== place.y) {
							owner.pointerBefore = pointer;
							owner.pointer = place;
						}
					});
				}
			},
			{ left: cardsLeft.main, top: iframeTop, framePage }
		);
		await recordDragEvents(page);

		const origins = {} as Record<WindowName, Point>;
		for (const [name, view] of [
			['second', second],
			['main', page]
		] as const) {
			const emptySpot = getEmptySpot(cardsLeft[name]);
			const { x, y } = await guessOrigin(view);
			origins[name] = await activateWindow(page, screen, name, {
				x: x + emptySpot.x,
				y: y + emptySpot.y
			});
		}
		return new TwoWindows(page, screen, layout, origins);
	}

	/** Adds the cards m1 and m2 to the main window, f1 and f2 to its iframe, s1 and s2 to the second window. */
	async addCards(): Promise<void> {
		await this.page.evaluate((mainLeft) => {
			const { draggable, dropTargetForElements } = window.library;
			const { monitorForElements, monitorForTextSelection } = window.library;
			const { pointerOutsideOfPreview, setCustomNativeDragPreview } = window.library;
			window.events = [];
			window.moveCount = 0;
			window.hasPicture = true;

			function addCard(view: Window, name: string, top: number, left = 0) {
				const card = view.document.createElement('div');
				card.id = name;
				card.textContent = name;
				card.style.cssText = `position: absolute; left: ${left + 50}px; top: ${top}px;
					width: 200px; height: 50px; background: orange;`;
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
			addCard(window, 'm1', 20, mainLeft);
			addCard(window, 'm2', 100, mainLeft);
			const frame = window.iframe.contentWindow as Window;
			addCard(frame, 'f1', 20);
			addCard(frame, 'f2', 100);
			addCard(window.second, 's1', 20);
			addCard(window.second, 's2', 100);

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
		}, this.#layout.cardsLeft.main);
	}

	/** Adds a list that scrolls during a drag, at a place from where the cards start. */
	async addList(name: WindowName | 'iframe', place: Rectangle): Promise<void> {
		const cardsLeft = name === 'iframe' ? 0 : this.#layout.cardsLeft[name];
		await this.evaluate(
			({ name, x, y, width, height }) => {
				const frame = window.iframe.contentWindow as Window;
				const view = { main: window, second: window.second, iframe: frame }[name];
				const list = view.document.createElement('div');
				list.id = 'list';
				list.style.cssText = `position: absolute; left: ${x}px; top: ${y}px; width: ${width}px;
					height: ${height}px; overflow: auto;`;
				const content = view.document.createElement('div');
				content.style.height = '100000px';
				list.append(content);
				view.document.body.append(list);
				window.library.autoScrollForElements({ element: list });
			},
			{ ...place, name, x: cardsLeft + place.x }
		);
	}

	/** Runs a function in the page, and gives its answer. */
	async evaluate<Result>(run: () => Result): Promise<Result>;
	async evaluate<Result, Argument>(
		run: (argument: Argument) => Result,
		argument: Argument
	): Promise<Result>;
	async evaluate(run: (argument: unknown) => unknown, argument?: unknown): Promise<unknown> {
		const answer = this.page.evaluate(run, argument);
		return this.#screen.isPressed ? this.#moveUntil(answer) : answer;
	}

	/**
	 * Moves the pointer a little until `answer` is there: on Windows, a browser with a drag going on
	 * only answers while the pointer moves.
	 */
	async #moveUntil<Result>(answer: Promise<Result>): Promise<Result> {
		let isAnswered = false;
		const markAnswered = () => {
			isAnswered = true;
		};
		answer.then(markAnswered, markAnswered);
		for (let count = 0; !isAnswered; count++) {
			const { x, y } = this.#position;
			await this.#screen.move({ x: x + (count % 2), y });
		}
		return answer;
	}

	/**
	 * Waits until the last event is `event`, then for a few moves more: a browser tells the system
	 * what a drop would do from the page's answer to a first move, and hears of the system's by the
	 * next ones.
	 */
	async waitForLast(event: string): Promise<void> {
		await this.waitUntil((expected) => window.events.at(-1) === expected, event);
		const target = (await this.evaluate(() => window.moveCount)) + 3;
		await this.waitUntil((expected) => window.moveCount >= expected, target);
	}

	/** Waits until `event` happened. */
	async waitFor(event: string): Promise<void> {
		await this.waitUntil((expected) => window.events.includes(expected), event);
	}

	/** Waits until `isDone` is true in the page, with the pointer moving a little as a hand does. */
	async waitUntil<Argument = undefined>(
		isDone: (argument: Argument) => boolean,
		argument?: Argument
	): Promise<void> {
		while (!(await this.#moveUntil(this.page.evaluate(isDone, argument as never)))) {
			// the page is asked again
		}
	}

	/** What happened since the last call. */
	async takeEvents(): Promise<string[]> {
		return this.evaluate(() => window.events.splice(0));
	}

	/** Moves the pointer straight to a point of a window, from where its cards start. */
	async moveTo(name: WindowName, point: Point): Promise<void> {
		const from = this.#position;
		const origin = this.#origins[name];
		this.#position = {
			x: origin.x + this.#layout.cardsLeft[name] + point.x,
			y: origin.y + point.y
		};
		for (let step = 1; step <= steps; step++) {
			const at = (start: number, end: number) => Math.round(start + ((end - start) * step) / steps);
			await this.#screen.move({
				x: at(from.x, this.#position.x),
				y: at(from.y, this.#position.y)
			});
		}
	}

	/** Moves the pointer to the middle of a card. */
	async moveToCard(card: string): Promise<void> {
		await this.moveTo(...getMiddle(card));
	}

	/** Drags a card until the page knows of it. */
	async lift(card: string): Promise<void> {
		const [name, point] = getMiddle(card);
		await this.activate(name);
		await this.pull(name, point, `start ${card}`);
	}

	/** Clicks in an empty part of a window: macOS gives the mouse to the active window alone. */
	async activate(name: WindowName): Promise<void> {
		await this.moveTo(name, getEmptySpot(0));
		this.#origins[name] = await activateWindow(this.page, this.#screen, name, this.#position);
	}

	/** Drags what is at a point of an active window until `event` happened. */
	async pull(name: WindowName, point: Point, event: string): Promise<void> {
		await this.#aim(name, point);
		await this.#screen.pressAndHold();
		const { x, y } = this.#position;
		for (let distance = 0; !(await this.hasEvent(event)); distance = (distance + 2) % 30) {
			await this.#screen.move({ x: x + distance, y });
		}
	}

	/**
	 * Moves the pointer to a point of a window, and checks that the page sees it there: a browser can
	 * hear late that its window was moved, and place the pointer wrongly until then.
	 */
	async #aim(name: WindowName, point: Point): Promise<void> {
		for (let isRight = false; !isRight;) {
			await this.moveTo(name, point);
			const known = this.#origins[name];
			const seen = await findOrigin(this.page, this.#screen, name, this.#position);
			if (seen) {
				isRight = isClose(seen.x, known.x) && isClose(seen.y, known.y);
				this.#origins[name] = seen;
			}
		}
	}

	async hasEvent(event: string): Promise<boolean> {
		return this.evaluate((expected) => window.events.includes(expected), event);
	}

	release(): void {
		this.#screen.release();
	}

	pressEscape(): void {
		this.#screen.pressEscape();
	}
}

/** Whether two positions are the same: a page can start at a fraction of a pixel, which it rounds. */
function isClose(first: number, second: number): boolean {
	return Math.abs(first - second) <= 1;
}

/** The middle of a card, from where the cards start in its window. */
function getMiddle(card: string): [WindowName, Point] {
	const top = card.startsWith('f') ? iframeTop : 0;
	return [
		card.startsWith('s') ? 'second' : 'main',
		{ x: 150, y: top + (card.endsWith('1') ? 45 : 125) }
	];
}

/** A point beside the cards and the iframe. */
function getEmptySpot(cardsLeft: number): Point {
	return { x: cardsLeft + 400, y: 150 };
}

/**
 * Clicks at a point of a window until its page hears of the pointer, and gives where the page is on
 * the screen. The page heard of the click once it hears of a later move.
 */
async function activateWindow(
	page: Page,
	screen: Screen,
	name: WindowName,
	point: Point
): Promise<Point> {
	let origin: Point | undefined;
	while (!origin) {
		await screen.move(point);
		screen.press();
		await screen.move(point);
		screen.release();
		origin = await findOrigin(page, screen, name, point);
	}
	return origin;
}

/** Opens a page in a window of its own, from another page which knows it as `second`. */
async function openWindow(opener: Page, url: string, place: Rectangle): Promise<Page> {
	const opened = opener.waitForEvent('popup');
	await opener.evaluate(
		({ url, place }) => {
			const { x, y, width, height } = place;
			const view = window.open(url, '', `popup,left=${x},top=${y},width=${width},height=${height}`);
			if (!view) {
				throw new Error('the browser refused to open a window');
			}
			window.second = view;
		},
		{ url, place }
	);
	const page = await opened;
	await page.waitForLoadState();

	// Playwright's WebKit gives every window the same place and size on macOS
	const isWebKit = opener.context().browser()?.browserType().name() === 'webkit';
	if (isWebKit && process.platform === 'darwin') {
		while (await page.evaluate(({ x, width }) => screenX !== x || outerWidth !== width, place)) {
			await placeFrontWindow('Playwright', { ...place, height: place.height + 60 });
		}
	}
	return page;
}

/** Where a window's page is on the screen, as far as the browser tells: to a few pixels. */
async function guessOrigin(page: Page): Promise<Point> {
	return page.evaluate(() => ({
		x: screenX + (outerWidth - innerWidth) / 2,
		y: screenY + outerHeight - innerHeight
	}));
}

/**
 * Where a window's page is on the screen, to a pixel: the pointer's position there, less the one the
 * page sees. `undefined` when the page doesn't hear of the pointer.
 *
 * The page can still hear of a place the pointer was in before, so it must see the pointer make the
 * very move it just made, back or forth.
 */
async function findOrigin(
	page: Page,
	screen: Screen,
	name: WindowName,
	{ x, y }: Point
): Promise<Point | undefined> {
	const inMain = name === 'main';
	await page.evaluate((inMain) => {
		delete (inMain ? window : window.second).pointer;
	}, inMain);
	const start = { x, y };
	const end = { x: x + 8, y: y + 6 };

	for (const [from, to] of [
		[start, end],
		[end, start]
	] as const) {
		await screen.move(from);
		await screen.move(to);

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
	return undefined;
}

export const test = base.extend<{ windows: TwoWindows }, { screenOfWorker: Screen }>({
	screenOfWorker: [
		// oxlint-disable-next-line no-empty-pattern -- Playwright reads the fixtures a function uses from it
		async ({}, use) => {
			const screen = await Screen.open();
			await use(screen);
		},
		{ scope: 'worker' }
	],
	launchOptions: [
		// the browser opens on the worker's screen
		async ({ screenOfWorker: _screen, browserName }, use) => {
			await use({
				headless: false,
				args:
					browserName === 'chromium' && process.platform === 'linux' ? ['--ozone-platform=x11'] : []
			});
		},
		{ scope: 'worker' }
	],
	// the window keeps the size its browser gives it, which its page's content follows
	viewport: null,
	windows: async ({ browserName, context, page, screenOfWorker }, use, testInfo) => {
		await servePages(context);
		const windows = await TwoWindows.open(page, screenOfWorker);
		await use(windows);
		if (testInfo.status !== testInfo.expectedStatus) {
			const events = await windows.evaluate(() => window.dragEvents);
			printDragEvents(`${testInfo.title} in ${browserName}`, events);
		}
		// a test that fails leaves the button pressed, for the next one too on a desktop's screen
		if (screenOfWorker.isPressed) {
			screenOfWorker.release();
		}
	}
});

export { expect } from '@playwright/test';
