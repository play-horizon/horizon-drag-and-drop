/**
 * The element at a point, under the honey pot.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { Position } from '../types.ts';
import { isHoneyPotElement } from './is-honey-pot-element.ts';

/** The element of `view` at a point relative to that window. */
export function getElementFromPointWithoutHoneypot(view: Window, client: Position): Element | null {
	const [top, second] = view.document.elementsFromPoint(client.x, client.y);

	if (!top) {
		return null;
	}

	if (isHoneyPotElement(top)) {
		return second ?? null;
	}

	return top;
}
