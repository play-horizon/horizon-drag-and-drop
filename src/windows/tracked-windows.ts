/**
 * The windows a drag can go through: the page's own, and each window where an element was
 * registered (one opened with `window.open`, a same-origin iframe).
 *
 * A window is known by its document, since a `Window` reference stays the same when the page in it
 * changes. It is tracked from the first registration of one of its elements until it closes.
 * @module
 */
import { bind } from 'bind-event-listener';

import type { CleanupFn } from '../types.ts';

type BindFn = (view: Window) => CleanupFn;
type CloseFn = (view: Window) => void;

/** The windows other than the page's own. */
const otherWindows = new Map<Document, Window>();
/**
 * The documents of the windows that closed. Their elements can still be registered, by code that
 * runs while the window closes or doesn't know yet that it did.
 */
const closedDocuments = new WeakSet<Document>();
/** What is bound in every window, with its cleanup in each. */
const bindings = new Set<{ bindIn: BindFn; cleanups: Map<Window, CleanupFn> }>();
const closeListeners = new Set<CloseFn>();

/** The window an element is in, or the page's own for an element in none (a template's content). */
export function getWindowOf(element: Element): Window {
	const { ownerDocument } = element;
	return ownerDocument === document ? window : (ownerDocument.defaultView ?? window);
}

/** The page's own window, then the others. */
export function getWindows(): Window[] {
	return [window, ...otherWindows.values()];
}

/** The page's own document, then those of the others. */
export function getDocuments(): Document[] {
	return [document, ...otherWindows.keys()];
}

/** Tracks the window an element is in, from now until that window closes, unless it already did. */
export function trackWindowOf(element: Element): void {
	const { ownerDocument } = element;
	const view = getWindowOf(element);
	if (view === window || otherWindows.has(ownerDocument) || closedDocuments.has(ownerDocument)) {
		return;
	}

	otherWindows.set(ownerDocument, view);
	for (const { bindIn, cleanups } of bindings) {
		cleanups.set(view, bindIn(view));
	}

	const unbind = bind(view, {
		type: 'pagehide',
		listener(event) {
			// The page may be shown again, with its elements and listeners as they are.
			if (event.persisted) {
				return;
			}
			unbind();
			stopTracking(ownerDocument, view);
		}
	});
}

/**
 * Stops tracking the windows that closed without telling their page: on macOS, WebKit tells the page
 * of a window that closes during a drag only once the drag is over.
 */
export function forgetClosedWindows(): void {
	for (const [ownerDocument, view] of otherWindows) {
		if (view.closed) {
			stopTracking(ownerDocument, view);
		}
	}
}

function stopTracking(ownerDocument: Document, view: Window): void {
	if (!otherWindows.delete(ownerDocument)) {
		return;
	}
	closedDocuments.add(ownerDocument);
	for (const { cleanups } of bindings) {
		cleanups.get(view)?.();
		cleanups.delete(view);
	}
	for (const listener of closeListeners) {
		listener(view);
	}
}

/** Whether the page of a tracked window is gone: the window closed, or shows another page. */
export function hasClosed(page: Document): boolean {
	return closedDocuments.has(page);
}

/** Runs `bindIn` for every window tracked now or later, until the cleanup. */
export function bindInEveryWindow(bindIn: BindFn): CleanupFn {
	const binding = { bindIn, cleanups: new Map<Window, CleanupFn>() };
	bindings.add(binding);
	for (const view of getWindows()) {
		binding.cleanups.set(view, bindIn(view));
	}

	return function cleanup() {
		bindings.delete(binding);
		for (const unbind of binding.cleanups.values()) {
			unbind();
		}
		binding.cleanups.clear();
	};
}

/** Calls `listener` with each window that closes, until the cleanup. */
export function onWindowClose(listener: CloseFn): CleanupFn {
	closeListeners.add(listener);
	return () => {
		closeListeners.delete(listener);
	};
}
