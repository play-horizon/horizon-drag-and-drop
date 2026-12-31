/**
 * Unit tests of elements: drag start.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, test } from 'vitest';
import { nextAnimationFrame } from '../../animation-frames.ts';
import { fireEvent } from '@testing-library/dom';

import {
	draggable,
	dropTargetForElements,
	monitorForElements
} from '../../../../src/element/adapter.ts';
import { combine } from '../../../../src/combine.ts';
import { appendToBody, getBubbleOrderedTree, reset } from '../../harness.ts';

afterEach(reset);

test('should notify the source draggable, drop targets in bubble order, then monitors in bind order', () => {
	const [draggableEl, child, parent] = getBubbleOrderedTree();
	const ordered: string[] = [];

	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(parent),
		monitorForElements({
			onDragStart: () => ordered.push('monitor1')
		}),
		dropTargetForElements({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: parent,
			onDragStart: () => ordered.push('parent:start')
		}),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: draggableEl,
			onDragStart: () => ordered.push('draggable')
		}),
		dropTargetForElements({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: child,
			onDragStart: () => ordered.push('child:start')
		}),
		monitorForElements({
			onDragStart: () => ordered.push('monitor2')
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragStart(draggableEl);

	// dragStart fires after an animation frame
	expect(ordered).toEqual([]);

	nextAnimationFrame();

	expect(ordered).toEqual([
		// draggable source
		'draggable',
		// bubble ordered drop targets
		'child:start',
		'parent:start',
		// monitors ordered in bind order
		'monitor1',
		'monitor2'
	]);

	cleanup();
});
