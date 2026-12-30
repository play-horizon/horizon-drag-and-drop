/**
 * Unit tests of elements: uniqueness.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, it } from 'vitest';
import { fireEvent } from '@testing-library/dom';

import { draggable, monitorForElements } from '../../../../src/element/adapter.ts';
import { combine } from '../../../../src/combine.ts';
import { appendToBody, getElements, reset } from '../../harness.ts';

afterEach(reset);

it('should not treat two monitors as equal that share the same arguments', () => {
	const [A] = getElements('div');
	const ordered: string[] = [];
	const args = {
		onGenerateDragPreview: () => ordered.push('monitor:preview')
	};
	const cleanup = combine(
		appendToBody(A),
		draggable({
			element: A,
			onGenerateDragPreview: () => ordered.push('draggable:preview')
		}),
		monitorForElements(args),
		monitorForElements(args)
	);

	fireEvent.dragStart(A);

	expect(ordered).toEqual(['draggable:preview', 'monitor:preview', 'monitor:preview']);

	cleanup();
});
