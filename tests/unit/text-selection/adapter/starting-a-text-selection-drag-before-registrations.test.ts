/**
 * Unit tests of dragged text selections: starting a text selection drag before registrations.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, it } from 'vitest';
import { nextAnimationFrame } from '../../animation-frames.ts';
import { fireEvent } from '@testing-library/dom';

import { dropTargetForTextSelection } from '../../../../src/text-selection/drop-target-for-text-selection.ts';
import { monitorForTextSelection } from '../../../../src/text-selection/monitor-for-text-selection.ts';
import { type CleanupFn } from '../../../../src/types.ts';
import { combine } from '../../../../src/combine.ts';
import { appendToBody, getElements, nativeDrag, reset } from '../../harness.ts';

afterEach(reset);

it('should notify monitors and drop targets that are mounted during a drag', () => {
	const cleanups: CleanupFn[] = [];
	const ordered: string[] = [];
	const [X, A] = getElements('div');
	const [paragraph] = getElements('p');
	paragraph.textContent = 'Hello world';

	cleanups.push(appendToBody(X, A, paragraph));

	nativeDrag.startTextSelectionDrag({
		element: paragraph
	});

	expect(ordered).toEqual([]);

	cleanups.push(
		combine(
			dropTargetForTextSelection({
				element: A,
				onDragEnter: () => ordered.push('A:enter'),
				onDragLeave: () => ordered.push('A:leave')
			}),
			dropTargetForTextSelection({
				element: X,
				onDragEnter: () => ordered.push('X:enter'),
				onDragLeave: () => ordered.push('X:leave')
			}),
			monitorForTextSelection({
				onDropTargetChange: () => ordered.push('monitor:change')
			})
		)
	);
	expect(ordered).toEqual([]);

	// complete a little movement over A
	// now "over A" according to the system
	fireEvent.dragOver(A);
	nextAnimationFrame();

	expect(ordered).toEqual(['A:enter', 'monitor:change']);
	ordered.length = 0;

	fireEvent.dragEnter(X);

	expect(ordered).toEqual(['A:leave', 'X:enter', 'monitor:change']);

	cleanups.forEach((fn) => fn());
});
