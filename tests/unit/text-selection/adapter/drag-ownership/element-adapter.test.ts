/**
 * Unit tests of dragged text selections: element adapter.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, test } from 'vitest';
import { draggable, monitorForElements } from '../../../../../src/element/adapter.ts';
import { monitorForTextSelection } from '../../../../../src/text-selection/monitor-for-text-selection.ts';
import { combine } from '../../../../../src/combine.ts';
import { appendToBody, getBubbleOrderedTree, nativeDrag, reset } from '../../../harness.ts';

afterEach(reset);

test('a text selection drag should not trigger the element adapter', () => {
	const [element] = getBubbleOrderedTree();
	element.textContent = 'Hello world';
	const ordered: string[] = [];
	const cleanup = combine(
		appendToBody(element),
		draggable({
			element,
			onGenerateDragPreview: () => ordered.push('draggable:preview')
		}),
		monitorForElements({
			onGenerateDragPreview: () => ordered.push('element-monitor:preview')
		}),
		monitorForTextSelection({
			onDragStart: () => ordered.push('text-monitor:preview')
		})
	);

	nativeDrag.startTextSelectionDrag({ element });

	expect(ordered).toEqual(['text-monitor:preview']);

	cleanup();
});
