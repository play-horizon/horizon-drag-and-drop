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
	return isNode(eventTarget) && eventTarget.ownerDocument !== view.document;
}
