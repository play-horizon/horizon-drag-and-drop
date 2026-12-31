/**
 * The drag events the browser sends to the main window, its iframe and the second window, printed when
 * a test fails: they tell whether the browser or the library is behind it.
 * @module
 */
import type { Page } from '@playwright/test';

/** A drag event, or several the same in a row, with the times of the first and the last. */
type RecordedEvent = { text: string; first: number; last: number; count: number };

declare global {
	interface Window {
		/** The drag events so far, in order. */
		dragEvents: RecordedEvent[];
	}
}

/** Records the drag events of every window, until it closes, reloads or shows another page. */
export async function recordDragEvents(page: Page): Promise<void> {
	await page.evaluate(() => {
		window.dragEvents = [];
		const describe = (target: EventTarget | null) => {
			try {
				return target ? (target as Element).id || (target as Node).nodeName : 'nothing';
			} catch {
				// Firefox names an element of an iframe that shows another site, and refuses to read it
				return 'an element of another site';
			}
		};

		for (const [name, view] of [
			['main', window],
			['iframe', window.iframe.contentWindow as Window],
			['second', window.second]
		] as const) {
			for (const type of [
				'dragstart',
				'dragenter',
				'dragover',
				'dragleave',
				'drop',
				'dragend'
			] as const) {
				view.addEventListener(
					type,
					({ target, relatedTarget }) => {
						const text = `${name} ${type} on ${describe(target)}, related to ${describe(relatedTarget)}`;
						const now = Math.round(performance.now());
						const previous = window.dragEvents.at(-1);
						if (previous?.text === text) {
							previous.last = now;
							previous.count++;
						} else {
							window.dragEvents.push({ text, first: now, last: now, count: 1 });
						}
					},
					{ capture: true }
				);
			}
		}
	});
}

/** Prints what was recorded during a test, with the times in milliseconds. */
export function printDragEvents(test: string, events: RecordedEvent[]): void {
	const lines = events.map(
		({ text, first, last, count }) =>
			`${first} ${text}${count > 1 ? `, ${count} times until ${last}` : ''}`
	);
	console.warn(
		[
			`The drag events of "${test}" (a window that reloads or shows another page is no longer heard):`,
			...lines
		].join('\n  ')
	);
}
