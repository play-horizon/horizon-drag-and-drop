/**
 * Unit tests of drags from outside the page: uncontrolled internal adapter.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, test } from 'vitest';
import { draggable } from '../../../../../src/element/adapter.ts';
import { monitorForExternal } from '../../../../../src/external/monitor-for-external.ts';
import { combine } from '../../../../../src/combine.ts';
import {
	appendToBody,
	getBubbleOrderedTree,
	getElements,
	nativeDrag,
	reset
} from '../../../harness.ts';

afterEach(reset);

test('uncontrolled internal native drags should not trigger the external adapter', () => {
	const [draggableEl, A] = getBubbleOrderedTree();
	const [link] = getElements('a');
	// @ts-expect-error - TS18048 - Value may be undefined.
	link.href = '#hello';
	const ordered: string[] = [];

	// @ts-expect-error - TS18048/TS2345 - Value may be undefined.
	A.appendChild(link);
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(A),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: draggableEl,
			onDragStart: () => ordered.push('draggable:start')
		}),
		monitorForExternal({
			onDragStart: () => ordered.push('monitor(external):start')
		})
	);

	nativeDrag.startInternal({
		// @ts-expect-error - TS2322 - Value may be undefined.
		target: link,
		items: [{ data: 'Plain text', type: 'text/plain' }]
	});

	expect(ordered).toEqual([]);

	cleanup();
});
