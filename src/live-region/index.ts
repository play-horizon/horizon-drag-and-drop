/**
 * The `horizon-drag-and-drop/live-region` entry point: messages for screen readers, such as where an
 * item went. Each window has a live region of its own, as a screen reader only speaks for the window
 * that has the focus.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { getDocuments } from '../windows/tracked-windows.ts';
import { announceDelay } from './announce-delay.ts';

const liveRegions = new WeakMap<Document, HTMLElement>();

/** The timer of the message that waits, if any. */
let timerId: ReturnType<typeof setTimeout> | undefined;

const size = '1px';

const visuallyHiddenStyles = {
	width: size,
	height: size,
	padding: '0',
	position: 'absolute',
	border: '0',
	clip: `rect(${size}, ${size}, ${size}, ${size})`,
	overflow: 'hidden',
	whiteSpace: 'nowrap',
	// Pulling upwards slightly to prevent the page
	// from growing when appended to a body that contains
	// an element with height:100%
	marginTop: `-${size}`,
	// Just being safe and letting this element not interfere with hitboxes
	pointerEvents: 'none'
};

/**
 * Creates a live region node, appends it to the body, and returns it.
 */
function createNode(ownerDocument: Document): HTMLElement {
	const node = ownerDocument.createElement('div');
	/**
	 * Using `role="status"` instead of `role="alert"` so that the message
	 * can be queued and read when able.
	 *
	 * We found with `role="alert"` the message was not reliably read when
	 * focus changed.
	 */
	node.setAttribute('role', 'status');
	Object.assign(node.style, visuallyHiddenStyles);
	ownerDocument.body.append(node);
	return node;
}

/**
 * Returns the live region of a document, creating one if necessary.
 */
function getLiveRegion(ownerDocument: Document): HTMLElement {
	const node = liveRegions.get(ownerDocument) ?? createNode(ownerDocument);
	liveRegions.set(ownerDocument, node);
	return node;
}

/**
 * Announces the provided message to assistive technology, in the window that has the focus: the
 * page's own, or another one where an element was registered.
 */
export function announce(message: string): void {
	clearTimeout(timerId);
	/**
	 * Calling this immediately to ensure a node exists and has time to be parsed
	 * and exposed in the accessibility tree.
	 */
	for (const ownerDocument of getDocuments()) {
		// a screen reader doesn't repeat a text that stays the same
		getLiveRegion(ownerDocument).textContent = '';
	}

	/**
	 * Updating the message in a timeout so that it's less likely to be interrupted.
	 *
	 * This function is often called right before focus changes,
	 * because the user has just taken an action.
	 * This focus change would often cause the message to be skipped / interrupted.
	 */
	timerId = setTimeout(() => {
		// after a drop in another window, some browsers give it the focus and some don't
		const focused = getDocuments().find((ownerDocument) => ownerDocument.hasFocus());
		getLiveRegion(focused ?? document).textContent = message;
	}, announceDelay);
}

/**
 * Removes the live region of every window. If there is none this is a no-op.
 */
export function cleanup(): void {
	clearTimeout(timerId);
	for (const ownerDocument of getDocuments()) {
		liveRegions.get(ownerDocument)?.remove();
		liveRegions.delete(ownerDocument);
	}
}
