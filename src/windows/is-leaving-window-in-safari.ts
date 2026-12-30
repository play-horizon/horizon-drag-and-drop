/**
 * Whether a drag leaves the window, in Safari.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { isSafari } from '../browser/is-safari.ts';
import { symbols } from './count-events-for-safari.ts';

export function isLeavingWindowInSafari({ dragLeave }: { dragLeave: DragEvent }): boolean {
	if (!isSafari()) {
		return false;
	}
	return dragLeave.hasOwnProperty(symbols.isLeavingWindow);
}
