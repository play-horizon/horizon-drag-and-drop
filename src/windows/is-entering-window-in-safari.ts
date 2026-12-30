/**
 * Whether a drag enters the window, in Safari.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { isSafari } from '../browser/is-safari.ts';
import { symbols } from './count-events-for-safari.ts';

export function isEnteringWindowInSafari({ dragEnter }: { dragEnter: DragEvent }): boolean {
	if (!isSafari()) {
		return false;
	}
	return dragEnter.hasOwnProperty(symbols.isEnteringWindow);
}
