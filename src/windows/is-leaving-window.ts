/**
 * Whether a drag leaves the window.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { isIFrame } from '../dom/node-types.ts';
import { isFirefox } from '../browser/is-firefox.ts';
import { isSafari } from '../browser/is-safari.ts';
import { isFromAnotherWindow } from './is-from-another-window.ts';
import { isLeavingWindowInSafari } from './is-leaving-window-in-safari.ts';

/** `view` is the window that heard the event. */
export function isLeavingWindow({
	view,
	dragLeave
}: {
	view: Window;
	dragLeave: DragEvent;
}): boolean {
	const { type, relatedTarget } = dragLeave;
	if (type !== 'dragleave') {
		return false;
	}

	if (isSafari()) {
		return isLeavingWindowInSafari({ dragLeave });
	}

	// Standard check: if going to `null` we are leaving the `window`
	if (relatedTarget == null) {
		return true;
	}

	/**
	 * 🦊 Exception: `iframe` in Firefox (`125.0`)
	 *
	 * Case 1: parent `window` → child `iframe`
	 * `dragLeave.relatedTarget` is element _inside_ the child `iframe`
	 * (foreign element)
	 *
	 * Case 2: child `iframe` → parent `window`
	 * `dragLeave.relatedTarget` is the `iframe` in the parent `window`
	 * (foreign element)
	 */

	if (isFirefox()) {
		return isFromAnotherWindow(view, relatedTarget);
	}

	/**
	 * 🌏 Exception: `iframe` in Chrome (`124.0`)
	 *
	 * Case 1: parent `window` → child `iframe`
	 * `dragLeave.relatedTarget` is the `iframe` in the parent `window`
	 *
	 * Case 2: child `iframe` → parent `window`
	 * `dragLeave.relatedTarget` is `null` *(standard check)*
	 */

	// Case 2
	return isIFrame(relatedTarget);
}
