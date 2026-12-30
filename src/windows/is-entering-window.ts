/**
 * Whether a drag enters the window.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { isIFrame } from '../dom/node-types.ts';
import { isFirefox } from '../browser/is-firefox.ts';
import { isSafari } from '../browser/is-safari.ts';
import { isEnteringWindowInSafari } from './is-entering-window-in-safari.ts';
import { isFromAnotherWindow } from './is-from-another-window.ts';

/** `view` is the window that heard the event. */
export function isEnteringWindow({
	view,
	dragEnter
}: {
	view: Window;
	dragEnter: DragEvent;
}): boolean {
	const { type, relatedTarget } = dragEnter;
	if (type !== 'dragenter') {
		return false;
	}

	if (isSafari()) {
		return isEnteringWindowInSafari({ dragEnter });
	}

	// standard check
	if (relatedTarget == null) {
		return true;
	}

	/**
	 * 🦊 Exception: `iframe` in Firefox (`125.0`)
	 *
	 * Case 1: parent `window` → child `iframe`
	 * `relatedTarget` is the `iframe` element in the parent `window`
	 * (foreign element)
	 *
	 * Case 2: child `iframe` → parent `window`
	 * `relatedTarget` is an element inside the child `iframe`
	 * (foreign element)
	 */

	if (isFirefox()) {
		return isFromAnotherWindow(view, relatedTarget);
	}

	/**
	 * 🌏 Exception: `iframe` in Chrome (`124.0`)
	 *
	 * Case 1: parent `window` → child `iframe`
	 * `relatedTarget` is `null` *(standard check)*
	 *
	 * Case 2: child `iframe` → parent `window`
	 * `relatedTarget` is the `iframe` element in the parent `window`
	 */

	// Case 2
	return isIFrame(relatedTarget);
}
