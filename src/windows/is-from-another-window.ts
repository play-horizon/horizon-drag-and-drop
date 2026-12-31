/**
 * Whether a node belongs to another window.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { isNode } from '../dom/node-types.ts';

/**
 * Is an `EventTarget` a `Node` from another window than `view`?
 */
export function isFromAnotherWindow(view: Window, eventTarget: EventTarget): boolean {
	try {
		return isNode(eventTarget) && eventTarget.ownerDocument !== view.document;
	} catch {
		// Firefox gives an element of another site's iframe, and refuses that anything of it is read
		return true;
	}
}
