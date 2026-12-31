/**
 * Unit tests of elements: conditional dragging.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/dom';

import { draggable, dropTargetForElements } from '../../../../src/element/adapter.ts';
import { combine } from '../../../../src/combine.ts';
import { appendToBody, getBubbleOrderedTree, getElements, reset } from '../../harness.ts';

afterEach(reset);

it('should be possible to opt out of a drag', () => {
	const [target] = getElements('div');
	const onGenerateDragPreview = vi.fn();
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(target),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: target,
			onGenerateDragPreview,
			canDrag: () => false
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragStart(target);

	expect(onGenerateDragPreview).not.toHaveBeenCalled();

	cleanup();
});

it('should not drag a parent when child is opting out of a drag', () => {
	const [child, parent] = getBubbleOrderedTree();
	const ordered: string[] = [];
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(parent),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: child,
			onGenerateDragPreview: () => ordered.push('child:preview'),
			canDrag: () => false
		}),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: parent,
			onGenerateDragPreview: () => ordered.push('parent:preview')
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragStart(child);

	expect(ordered).toEqual([]);

	cleanup();
});

it('should allow a parent to drag when a child opts out of dragging altogether!', () => {
	// This test doesn't really exercise much, but it does validate this:
	// https://twitter.com/alexandereardon/status/1531058393837752321
	const [parent] = getBubbleOrderedTree();
	const ordered: string[] = [];
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(parent),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: parent,
			onGenerateDragPreview: () => ordered.push('parent:preview')
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragStart(parent);

	expect(ordered).toEqual(['parent:preview']);

	cleanup();
});

it('should not try to collect draggable data when opting out of a drag', () => {
	const [target] = getElements('div');
	const onGenerateDragPreview = vi.fn();
	const getData = vi.fn();
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(target),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: target,
			onGenerateDragPreview,
			getInitialData: getData,
			canDrag: () => false
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragStart(target);

	expect(getData).not.toHaveBeenCalled();
	expect(onGenerateDragPreview).not.toHaveBeenCalled();

	cleanup();
});

it('should not try to collect drop target data when opting out of a drag', () => {
	const [target] = getElements('div');
	const onGenerateDragPreview = vi.fn();
	const getDropTargetData = vi.fn();
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(target),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: target,
			onGenerateDragPreview,
			canDrag: () => false
		}),
		dropTargetForElements({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: target,
			getData: getDropTargetData
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragStart(target);

	expect(getDropTargetData).not.toHaveBeenCalled();
	expect(onGenerateDragPreview).not.toHaveBeenCalled();

	cleanup();
});
