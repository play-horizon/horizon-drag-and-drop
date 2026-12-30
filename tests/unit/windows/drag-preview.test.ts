/**
 * Unit tests of the drag's picture and of the honey pot: which window they are in.
 * @module
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { combine } from '../../../src/combine.ts';
import {
	blockDraggingToIFrames,
	draggable,
	dropTargetForElements,
	pointerOutsideOfPreview,
	setCustomNativeDragPreview
} from '../../../src/element/index.ts';
import type { CleanupFn } from '../../../src/types.ts';
import { appendToBody, firePointer, reset } from '../harness.ts';
import { fireDrag, lift, openWindow, type SecondWindow } from './harness.ts';

const honeyPotSelector = '[data-horizon-drag-and-drop-honey-pot]';
let second: SecondWindow;
let source: HTMLElement;
let target: HTMLElement;
let cleanup: CleanupFn;

beforeEach(() => {
	second = openWindow();
	source = second.add('div');
	target = document.createElement('div');
	cleanup = combine(appendToBody(target), dropTargetForElements({ element: target }));
});

afterEach(() => {
	cleanup();
	second.close();
	reset();
});

it('should draw the preview in the window the drag starts from', async () => {
	let container: HTMLElement | null = null;
	const setDragImage = vi.fn();
	const getComputedStyle = vi
		.spyOn(second.view, 'getComputedStyle')
		.mockReturnValue({ direction: 'rtl' } as CSSStyleDeclaration);
	const unbind = draggable({
		element: source,
		onGenerateDragPreview: () =>
			setCustomNativeDragPreview({
				nativeSetDragImage: setDragImage,
				getOffset: pointerOutsideOfPreview({ x: '1px', y: '1px' }),
				render(args) {
					container = args.container;
					container.getBoundingClientRect = () => new DOMRect(0, 0, 30, 10);
				}
			})
	});

	fireDrag(source, 'dragstart');
	expect(container).not.toBeNull();
	expect(second.view.document.body.contains(container)).toBe(true);

	await Promise.resolve();
	expect(getComputedStyle).toHaveBeenCalled();
	// a right to left page: the pointer is at the top right of the picture
	expect(setDragImage).toHaveBeenCalledExactlyOnceWith(container, 30, 0);

	fireDrag(source, 'dragend');
	expect(second.view.document.body.contains(container)).toBe(false);
	unbind();
});

it('should draw the preview of a later drag in the main window', () => {
	const documents: Document[] = [];
	const unbind = combine(
		...[source, target].map((element) =>
			draggable({
				element,
				onGenerateDragPreview: ({ nativeSetDragImage }) =>
					setCustomNativeDragPreview({
						nativeSetDragImage,
						render: ({ container }) => {
							documents.push(container.ownerDocument);
						}
					})
			})
		)
	);

	lift(source);
	fireDrag(source, 'dragend');
	lift(target);
	fireDrag(target, 'dragend');

	expect(documents).toEqual([second.view.document, document]);
	unbind();
});

it('should put the honey pot where the drag started, in its window', () => {
	const unbind = draggable({ element: source });

	firePointer.move(source, { clientX: 20, clientY: 30 });
	lift(source, { x: 21, y: 31 });

	const honeyPot = second.view.document.querySelector<HTMLElement>(honeyPotSelector);
	// 2px wide, around the last position of the pointer
	expect(honeyPot?.style.left).toBe('19px');
	expect(honeyPot?.style.top).toBe('29px');
	expect(document.querySelector(honeyPotSelector)).toBeNull();

	fireDrag(source, 'dragend', { x: 20, y: 30 });
	expect(second.view.document.querySelector(honeyPotSelector)).toBeNull();
	unbind();
});

it("should not use the pointer's last position in another window", () => {
	const unbind = draggable({ element: source });

	firePointer.move(document.body, { clientX: 200, clientY: 300 });
	lift(source, { x: 21, y: 31 });

	expect(second.view.document.querySelector<HTMLElement>(honeyPotSelector)?.style.left).toBe(
		'20px'
	);
	fireDrag(source, 'dragend', { x: 21, y: 31 });
	unbind();
});

it('should keep the honey pot until the pointer is back when the drop is in another window', () => {
	const unbind = draggable({ element: source });

	lift(source, { x: 20, y: 30 });
	fireDrag(target, 'dragenter', { x: 20, y: 30 });
	fireDrag(target, 'drop', { x: 20, y: 30 });
	expect(second.view.document.querySelector(honeyPotSelector)).not.toBeNull();

	firePointer.move(document.body);
	expect(second.view.document.querySelector(honeyPotSelector)).not.toBeNull();
	firePointer.move(source);
	expect(second.view.document.querySelector(honeyPotSelector)).toBeNull();
	unbind();
});

it('should block the iframes of every window', () => {
	const iframe = second.add('iframe');
	const unbind = combine(
		draggable({ element: source }),
		blockDraggingToIFrames({ element: source })
	);

	lift(source);
	expect(iframe.style.pointerEvents).toBe('none');
	fireDrag(source, 'dragend');
	expect(iframe.style.pointerEvents).toBe('');
	unbind();
});
