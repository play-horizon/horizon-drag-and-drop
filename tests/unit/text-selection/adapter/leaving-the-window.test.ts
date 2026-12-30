/**
 * Unit tests of dragged text selections: leaving the window.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, it } from 'vitest';
import { monitorForTextSelection } from '../../../../src/text-selection/monitor-for-text-selection.ts';
import { combine } from '../../../../src/combine.ts';
import { appendToBody, getElements, nativeDrag, reset, userEvent } from '../../harness.ts';

afterEach(reset);

it('should not end an text selection drag when dragging out of the window', () => {
	const [paragraph] = getElements('p');
	paragraph.textContent = 'Hello world';
	const ordered: string[] = [];
	const cleanup = combine(
		appendToBody(paragraph),
		monitorForTextSelection({
			onDragStart() {
				ordered.push('monitor:start');
			},
			onDrop() {
				ordered.push('monitor:drop');
			}
		})
	);

	// First enter event is into A
	nativeDrag.startTextSelectionDrag({
		element: paragraph
	});

	expect(ordered).toEqual(['monitor:start']);
	ordered.length = 0;

	// leaving the window does not end the drag
	userEvent.leaveWindow();

	expect(ordered).toEqual([]);

	// finishing the drag with an explicit cancel
	userEvent.cancel();
	expect(ordered).toEqual(['monitor:drop']);

	cleanup();
});
