/**
 * Moves the "Done" column to a window of its own, and back: its items are dragged from one window
 * to the other as in the page.
 * @module
 */
import { findElement } from './find-element.ts';

/** @param render Shows the columns again, which registers their items in the window they are in. */
export function openInWindow(panel: HTMLElement, render: () => void): void {
	const columns = findElement('columns');
	const button = findElement('move-panel');
	const blocked = findElement('blocked');
	let opened: Window | null = null;

	button.addEventListener('click', () => {
		if (opened) {
			opened.close();
			return;
		}
		const view = window.open('window.html', '', 'popup,width=360,height=420');
		blocked.textContent = view ? '' : 'The browser blocked the window. Allow it, then try again.';
		button.toggleAttribute('disabled', view !== null);
		view?.addEventListener('load', () => {
			opened = view;
			button.removeAttribute('disabled');
			view.document.documentElement.dataset['theme'] =
				document.documentElement.dataset['theme'] ?? '';
			view.document.body.append(panel);
			button.textContent = 'Put back';
			render();
			view.addEventListener('pagehide', () => {
				opened = null;
				columns.append(panel);
				button.textContent = 'Open in a window';
				render();
				// Reloaded, it would stay open and empty. WebKit doesn't close a window during this event.
				setTimeout(() => view.close());
			});
		});
	});
	// its code runs in this page
	window.addEventListener('pagehide', () => opened?.close());
}
