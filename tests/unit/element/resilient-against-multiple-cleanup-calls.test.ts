/**
 * Unit tests of elements: resilient against multiple cleanup calls.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, it, test } from 'vitest';
import { draggable, dropTargetForElements } from '../../../src/element/adapter.ts';
import { combine } from '../../../src/combine.ts';
import { appendToBody, getElements, reset, userEvent } from '../harness.ts';

afterEach(reset);

test('calling cleanup multiple times for a draggable should not affect other draggables', () => {
	const [A, B] = getElements('div');
	const ordered: string[] = [];

	// The cleanup functions for `appendToBody` are placed in a separate `combine`
	// function, so we can call the cleanup functions for `draggable` multiple times
	// @ts-expect-error - TS2345 - Value may be undefined.
	const cleanupDocument = combine(appendToBody(A), appendToBody(B));

	const cleanupA = draggable({
		// @ts-expect-error - TS2322 - Value may be undefined.
		element: A,
		onDragStart: () => ordered.push('a:start')
	});

	const cleanupB = draggable({
		// @ts-expect-error - TS2322 - Value may be undefined.
		element: B,
		onDragStart: () => ordered.push('b:start')
	});

	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.lift(A);
	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.drop(A);

	expect(ordered).toEqual(['a:start']);
	ordered.length = 0;

	cleanupA();

	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.lift(A);
	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.drop(A);

	// No longer listening to drag events for A
	expect(ordered).toEqual([]);

	// Call cleanup function for A again
	cleanupA();

	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.lift(B);
	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.drop(B);

	// Should still be listening to drag events for B
	expect(ordered).toEqual(['b:start']);

	cleanupB();
	cleanupDocument();
});

it('calling cleanup multiple times for a drop target registration should not affect other registrations for that element', () => {
	const [dropTarget] = getElements('div');

	const cleanup1 = dropTargetForElements({
		// @ts-expect-error - TS2322 - Value may be undefined.
		element: dropTarget
	});

	expect(dropTarget.hasAttribute('data-horizon-drag-and-drop-target-for-element')).toBe(true);

	cleanup1();

	expect(dropTarget.hasAttribute('data-horizon-drag-and-drop-target-for-element')).toBe(false);

	// Create a separate drop target registration for the same element
	const cleanup2 = dropTargetForElements({
		// @ts-expect-error - TS2322 - Value may be undefined.
		element: dropTarget
	});

	expect(dropTarget.hasAttribute('data-horizon-drag-and-drop-target-for-element')).toBe(true);

	// Call the cleanup function for the first drop target registration of the element
	cleanup1();

	// The drop target registration should still be active
	expect(dropTarget.hasAttribute('data-horizon-drag-and-drop-target-for-element')).toBe(true);

	cleanup2();

	expect(dropTarget.hasAttribute('data-horizon-drag-and-drop-target-for-element')).toBe(false);
});
