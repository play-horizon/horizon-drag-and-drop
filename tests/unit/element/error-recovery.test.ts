/**
 * Unit tests of elements: error recovery.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, test } from 'vitest';
import { fireEvent } from '@testing-library/dom';

import { draggable } from '../../../src/element/adapter.ts';
import { combine } from '../../../src/combine.ts';
import { appendToBody, getElements, reset } from '../harness.ts';

afterEach(reset);

test('an error in "dragstart" will cause a "dragend" which will cancel the drag', () => {
	const [draggableEl] = getElements('div');
	const ordered: string[] = [];
	const cleanup = combine(
		appendToBody(draggableEl),
		draggable({
			element: draggableEl,
			onDragStart: () => ordered.push('start'),
			onDrop: () => ordered.push('drop')
		})
	);

	fireEvent.dragStart(draggableEl);

	// simulating an error in "dragstart"
	fireEvent.dragEnd(draggableEl);

	expect(ordered).toEqual(['start', 'drop']);

	cleanup();
});
