/**
 * Unit tests of elements: block dragging to iframes.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, it } from 'vitest';
import { nextAnimationFrame } from '../animation-frames.ts';
import { fireEvent } from '@testing-library/dom';

import { draggable, dropTargetForElements } from '../../../src/element/adapter.ts';
import type { CleanupFn } from '../../../src/types.ts';
import { combine } from '../../../src/combine.ts';
import { blockDraggingToIFrames } from '../../../src/element/block-dragging-to-iframes.ts';
import { appendToBody, getElements, reset, userEvent } from '../harness.ts';

afterEach(reset);

function isPointerEventsBlocked(iframe: HTMLIFrameElement): boolean {
	return (
		iframe.style.getPropertyValue('pointer-events') === 'none' &&
		iframe.style.getPropertyPriority('pointer-events') === 'important'
	);
}

it('should block dragging to iframes during a drag', () => {
	const [iframe] = getElements('iframe');
	const [element] = getElements('div');
	const ordered: string[] = [];
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(iframe, element),
		// @ts-expect-error - TS2322 - Value may be undefined.
		blockDraggingToIFrames({ element }),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element,
			onGenerateDragPreview: () => ordered.push('preview'),
			onDragStart: () => ordered.push('start'),
			onDrop: () => ordered.push('drop')
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragStart(element);

	expect(ordered).toEqual(['preview']);
	ordered.length = 0;
	// @ts-expect-error - TS2345 - Value may be undefined.
	expect(isPointerEventsBlocked(iframe)).toBe(true);

	// finish the lift

	nextAnimationFrame();
	expect(ordered).toEqual(['start']);
	ordered.length = 0;
	// @ts-expect-error - TS2345 - Value may be undefined.
	expect(isPointerEventsBlocked(iframe)).toBe(true);

	// end the drag
	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragEnd(element);

	expect(ordered).toEqual(['drop']);
	ordered.length = 0;
	// @ts-expect-error - TS2345 - Value may be undefined.
	expect(isPointerEventsBlocked(iframe)).toBe(false);

	cleanup();
});

it('should block dragging to iframes even if unregistered during a drag', () => {
	const [iframe] = getElements('iframe');
	const [element, A] = getElements('div');
	const ordered: string[] = [];
	// @ts-expect-error - TS2322 - Value may be undefined.
	const unregister = blockDraggingToIFrames({ element });
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(iframe, element, A),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element,
			onGenerateDragPreview: () => ordered.push('preview'),
			onDragStart: () => ordered.push('start'),
			onDropTargetChange: () => ordered.push('change'),
			onDrop: () => ordered.push('drop')
		}),
		dropTargetForElements({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: A
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.lift(element);

	expect(ordered).toEqual(['preview', 'start']);
	ordered.length = 0;
	// @ts-expect-error - TS2345 - Value may be undefined.
	expect(isPointerEventsBlocked(iframe)).toBe(true);

	unregister();

	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragEnter(A);
	expect(ordered).toEqual(['change']);
	ordered.length = 0;
	// @ts-expect-error - TS2345 - Value may be undefined.
	expect(isPointerEventsBlocked(iframe)).toBe(true);

	// end the drag
	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.drop(element);

	expect(ordered).toEqual(['drop']);
	ordered.length = 0;
	// @ts-expect-error - TS2345 - Value may be undefined.
	expect(isPointerEventsBlocked(iframe)).toBe(false);

	cleanup();
});

it('should block dragging to iframes [multiple registrations]', () => {
	const [iframe] = getElements('iframe');
	const [element] = getElements('div');
	const ordered: string[] = [];
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(iframe, element),
		// @ts-expect-error - TS2322 - Value may be undefined.
		blockDraggingToIFrames({ element }),
		// @ts-expect-error - TS2322 - Value may be undefined.
		blockDraggingToIFrames({ element }),
		// @ts-expect-error - TS2322 - Value may be undefined.
		blockDraggingToIFrames({ element }),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element,
			onGenerateDragPreview: () => ordered.push('preview'),
			onDragStart: () => ordered.push('start'),
			onDrop: () => ordered.push('drop')
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.lift(element);

	expect(ordered).toEqual(['preview', 'start']);
	ordered.length = 0;
	// @ts-expect-error - TS2345 - Value may be undefined.
	expect(isPointerEventsBlocked(iframe)).toBe(true);

	// end the drag
	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragEnd(element);

	expect(ordered).toEqual(['drop']);
	ordered.length = 0;
	// @ts-expect-error - TS2345 - Value may be undefined.
	expect(isPointerEventsBlocked(iframe)).toBe(false);

	cleanup();
});

it('should not block when there are no more registrations', () => {
	const [iframe] = getElements('iframe');
	const [element] = getElements('div');
	const ordered: string[] = [];
	// @ts-expect-error - TS2322 - Value may be undefined.
	const unregister = blockDraggingToIFrames({ element });
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(iframe, element),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element,
			onGenerateDragPreview: () => ordered.push('preview'),
			onDragStart: () => ordered.push('start'),
			onDrop: () => ordered.push('drop')
		})
	);

	// first interaction: expecting to be blocked

	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.lift(element);

	expect(ordered).toEqual(['preview', 'start']);
	ordered.length = 0;
	// @ts-expect-error - TS2345 - Value may be undefined.
	expect(isPointerEventsBlocked(iframe)).toBe(true);

	// end the drag
	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragEnd(element);

	expect(ordered).toEqual(['drop']);
	ordered.length = 0;
	// @ts-expect-error - TS2345 - Value may be undefined.
	expect(isPointerEventsBlocked(iframe)).toBe(false);

	// first interaction: no more blocking as fix is unregistered
	unregister();

	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.lift(element);

	expect(ordered).toEqual(['preview', 'start']);
	ordered.length = 0;
	// @ts-expect-error - TS2345 - Value may be undefined.
	expect(isPointerEventsBlocked(iframe)).toBe(false);

	// end the drag
	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragEnd(element);

	expect(ordered).toEqual(['drop']);
	ordered.length = 0;
	// @ts-expect-error - TS2345 - Value may be undefined.
	expect(isPointerEventsBlocked(iframe)).toBe(false);

	cleanup();
});

it('should not block dragging to iframes mounted during a drag', () => {
	const [iframe] = getElements('iframe');
	const [element, A] = getElements('div');
	const ordered: string[] = [];
	const cleanups: CleanupFn[] = [
		combine(
			// @ts-expect-error - TS2345 - Value may be undefined.
			appendToBody(iframe, element, A),
			// @ts-expect-error - TS2322 - Value may be undefined.
			blockDraggingToIFrames({ element }),
			draggable({
				// @ts-expect-error - TS2322 - Value may be undefined.
				element,
				onGenerateDragPreview: () => ordered.push('preview'),
				onDragStart: () => ordered.push('start'),
				onDrop: () => ordered.push('drop'),
				onDropTargetChange: () => ordered.push('change')
			}),
			dropTargetForElements({
				// @ts-expect-error - TS2322 - Value may be undefined.
				element: A
			})
		)
	];

	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.lift(element);

	expect(ordered).toEqual(['preview', 'start']);
	ordered.length = 0;
	// @ts-expect-error - TS2345 - Value may be undefined.
	expect(isPointerEventsBlocked(iframe)).toBe(true);

	// Adding a new iframe.
	// Expecting pointer events won't be added during this drag.
	const [addedIframe] = getElements('iframe');
	// @ts-expect-error - TS2345 - Value may be undefined.
	cleanups.push(appendToBody(addedIframe));

	// [] -> [A]
	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragEnter(A);

	expect(ordered).toEqual(['change']);
	ordered.length = 0;
	// @ts-expect-error - TS2345 - Value may be undefined.
	expect(isPointerEventsBlocked(addedIframe)).toBe(false);
	// @ts-expect-error - TS2345 - Value may be undefined.
	expect(isPointerEventsBlocked(iframe)).toBe(true);

	// end the drag
	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.drop(A);

	expect(ordered).toEqual(['drop']);
	ordered.length = 0;
	// @ts-expect-error - TS2345 - Value may be undefined.
	expect(isPointerEventsBlocked(iframe)).toBe(false);
	// @ts-expect-error - TS2345 - Value may be undefined.
	expect(isPointerEventsBlocked(addedIframe)).toBe(false);

	combine(...cleanups)();
});

it('should only block dragging for the provided element', () => {
	const [iframe] = getElements('iframe');
	const [first, second] = getElements('div');
	const ordered: string[] = [];
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(iframe, first),
		// @ts-expect-error - TS2322 - Value may be undefined.
		blockDraggingToIFrames({ element: second }),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: first,
			onGenerateDragPreview: () => ordered.push('first:preview'),
			onDragStart: () => ordered.push('first:start'),
			onDrop: () => ordered.push('first:drop')
		}),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: second,
			onGenerateDragPreview: () => ordered.push('second:preview'),
			onDragStart: () => ordered.push('second:start'),
			onDrop: () => ordered.push('second:drop')
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.lift(first);

	expect(ordered).toEqual(['first:preview', 'first:start']);
	ordered.length = 0;
	// @ts-expect-error - TS2345 - Value may be undefined.
	expect(isPointerEventsBlocked(iframe)).toBe(false);

	// end the drag
	userEvent.cancel();

	expect(ordered).toEqual(['first:drop']);
	ordered.length = 0;
	// @ts-expect-error - TS2345 - Value may be undefined.
	expect(isPointerEventsBlocked(iframe)).toBe(false);

	cleanup();
});
