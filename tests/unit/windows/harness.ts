/**
 * What the unit tests of several windows share: a second window, which is a same-origin iframe as
 * jsdom opens no other, with classes of its own (`Element`, `Text`…) like any window.
 * @module
 */
import assert from 'node:assert/strict';
import { installAnimationFrames, nextAnimationFrame } from '../animation-frames.ts';

export type SecondWindow = {
	view: Window;
	/** Adds an element to the window's page. */
	add: <TagName extends keyof HTMLElementTagNameMap>(
		tagName: TagName
	) => HTMLElementTagNameMap[TagName];
	/** Closes the window, with the event that tells its page. */
	close: () => void;
	/** Closes the window as WebKit does during a drag on macOS: its page isn't told. */
	closeSilently: () => void;
};

export function openWindow(): SecondWindow {
	const iframe = document.createElement('iframe');
	document.body.append(iframe);
	const view = iframe.contentWindow;
	assert(view);

	installAnimationFrames(view);
	view.document.elementsFromPoint = () => [];

	return {
		view,
		add(tagName) {
			const element = view.document.createElement(tagName);
			view.document.body.append(element);
			return element;
		},
		close() {
			view.dispatchEvent(new Event('pagehide'));
			iframe.remove();
		},
		closeSilently() {
			Object.defineProperty(view, 'closed', { value: true });
		}
	};
}

type DragEventName = 'dragstart' | 'dragenter' | 'dragover' | 'dragleave' | 'drop' | 'dragend';

/** Dispatches a drag event at a point of the target's window. */
export function fireDrag(
	target: Node,
	type: DragEventName,
	{ x = 0, y = 0, text }: { x?: number; y?: number; text?: string } = {}
): DragEvent {
	const event = new DragEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y });
	if (text != null) {
		event.dataTransfer?.items.add(text, 'text/plain');
	}
	target.dispatchEvent(event);
	return event;
}

/** Starts the drag of an element, up to its `onDragStart`. */
export function lift(element: HTMLElement, point: { x?: number; y?: number } = {}): void {
	fireDrag(element, 'dragstart', point);
	const view = element.ownerDocument.defaultView;
	assert(view);
	nextAnimationFrame(element.ownerDocument === document ? window : view);
}

/** Moves the pointer over an element, up to the drag's `onDrag`. */
export function moveOver(element: Element, point: { x?: number; y?: number } = {}): void {
	fireDrag(element, 'dragenter', point);
	fireDrag(element, 'dragover', point);
	const view = element.ownerDocument.defaultView;
	assert(view);
	nextAnimationFrame(element.ownerDocument === document ? window : view);
}
