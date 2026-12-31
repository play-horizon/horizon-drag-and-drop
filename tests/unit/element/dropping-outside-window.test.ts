/**
 * Unit tests of elements: dropping outside window.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, it } from 'vitest';
import { draggable } from '../../../src/element/adapter.ts';
import { combine } from '../../../src/combine.ts';
import { appendToBody, getElements, reset, userEvent } from '../harness.ts';

afterEach(reset);

it('should cancel the drag', () => {
	const [draggableEl] = getElements('div');
	const ordered: string[] = [];
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(draggableEl),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: draggableEl,
			onDragStart: () => ordered.push('start'),
			onDrop: () => ordered.push('drop')
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.lift(draggableEl);

	expect(ordered).toEqual(['start']);
	ordered.length = 0;

	userEvent.leaveWindow();

	// no changes yet
	expect(ordered).toEqual([]);

	userEvent.cancel(draggableEl);

	expect(ordered).toEqual(['drop']);

	cleanup();
});

it('should cancel a drag if a "pointermove" occurs (should not happen during a drag)', () => {
	const [draggableEl] = getElements('div');
	const ordered: string[] = [];
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(draggableEl),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: draggableEl,
			onDragStart: () => ordered.push('start'),
			onDrop: () => ordered.push('drop')
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.lift(draggableEl);

	expect(ordered).toEqual(['start']);
	ordered.length = 0;

	userEvent.leaveWindow();

	// no changes yet
	expect(ordered).toEqual([]);

	// pointer events
	userEvent.rougePointerMoves();
	expect(ordered).toEqual(['drop']);

	cleanup();
});
