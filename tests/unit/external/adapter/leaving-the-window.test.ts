/**
 * Unit tests of drags from outside the page: leaving the window.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, it } from 'vitest';
import { dropTargetForExternal } from '../../../../src/external/drop-target-for-external.ts';
import { monitorForExternal } from '../../../../src/external/monitor-for-external.ts';
import { combine } from '../../../../src/combine.ts';
import { appendToBody, getBubbleOrderedTree, nativeDrag, reset, userEvent } from '../../harness.ts';

afterEach(reset);

it('should end an external drag when dragging out of the window', () => {
	const [A] = getBubbleOrderedTree();
	const types: string[] = [];
	const ordered: string[] = [];
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(A),
		dropTargetForExternal({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: A
		}),
		monitorForExternal({
			onDragStart(args) {
				ordered.push(`start:external`);
				types.push(...args.source.types);
			},
			onDrop() {
				ordered.push(`drop:external`);
			}
		})
	);

	// First enter event is into A
	nativeDrag.startExternal({
		items: [{ data: 'Hi there', type: 'plain/text' }],
		target: A
	});

	expect(types).toEqual(['plain/text']);
	expect(ordered).toEqual(['start:external']);
	ordered.length = 0;

	userEvent.leaveWindow();

	expect(ordered).toEqual(['drop:external']);

	cleanup();
});
