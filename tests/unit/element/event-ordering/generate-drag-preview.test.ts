/**
 * Unit tests of elements: generate drag preview.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, it } from 'vitest';
import { fireEvent } from '@testing-library/dom';

import {
	draggable,
	dropTargetForElements,
	monitorForElements
} from '../../../../src/element/adapter.ts';
import { combine } from '../../../../src/combine.ts';
import { appendToBody, getBubbleOrderedTree, reset } from '../../harness.ts';

afterEach(reset);

it('should notify the source draggable, drop targets in bubble order, then monitors in bind order', () => {
	const [draggableEl, child, parent] = getBubbleOrderedTree();
	child.appendChild(draggableEl);
	parent.appendChild(child);
	const ordered: string[] = [];

	const cleanup = combine(
		appendToBody(parent),
		monitorForElements({
			onGenerateDragPreview: () => ordered.push('monitor1')
		}),
		dropTargetForElements({
			element: parent,
			onGenerateDragPreview: () => ordered.push('parent')
		}),
		draggable({
			element: draggableEl,
			onGenerateDragPreview: () => ordered.push('draggable')
		}),
		dropTargetForElements({
			element: child,
			onGenerateDragPreview: () => ordered.push('child')
		}),
		monitorForElements({
			onGenerateDragPreview: () => ordered.push('monitor2')
		})
	);

	fireEvent.dragStart(draggableEl);

	expect(ordered).toEqual([
		// draggable source
		'draggable',
		// bubble ordered drop targets
		'child',
		'parent',
		// monitors ordered in bind order
		'monitor1',
		'monitor2'
	]);

	cleanup();
});
