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
	link.href = '#hello';
	const ordered: string[] = [];

	A.appendChild(link);
	const cleanup = combine(
		appendToBody(A),
		draggable({
			element: draggableEl,
			onDragStart: () => ordered.push('draggable:start')
		}),
		monitorForExternal({
			onDragStart: () => ordered.push('monitor(external):start')
		})
	);

	nativeDrag.startInternal({
		target: link,
		items: [{ data: 'Plain text', type: 'text/plain' }]
	});

	expect(ordered).toEqual([]);

	cleanup();
});
