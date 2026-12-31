/**
 * Unit tests of dragged text selections: text target.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, it, test } from 'vitest';
import { nextAnimationFrame } from '../../animation-frames.ts';
import { monitorForTextSelection } from '../../../../src/text-selection/monitor-for-text-selection.ts';
import { combine } from '../../../../src/combine.ts';
import { appendToBody, getElements, getFirstTextNode, nativeDrag, reset } from '../../harness.ts';

afterEach(reset);

test('standard - use provided text element', () => {
	const [paragraph] = getElements('p');
	// @ts-expect-error - TS18048 - Value may be undefined.
	paragraph.textContent = 'Text to be dragged';
	const ordered: Text[] = [];

	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(paragraph),
		monitorForTextSelection({
			onDragStart: (args) => ordered.push(args.source.target)
		})
	);

	nativeDrag.startTextSelectionDrag({
		// @ts-expect-error - TS2322 - Value may be undefined.
		element: paragraph
	});

	expect(ordered).toEqual([document.createTextNode('Text to be dragged')]);

	cleanup();
});

it('should not start a drag if there is no text in the drag', () => {
	const [paragraph] = getElements('p');
	// @ts-expect-error - TS18048 - Value may be undefined.
	paragraph.textContent = 'Text to be dragged';
	const ordered: Text[] = [];

	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(paragraph),
		monitorForTextSelection({
			onDragStart: (args) => ordered.push(args.source.target)
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	const text = getFirstTextNode(paragraph);

	const event = new DragEvent('dragstart', {
		cancelable: true,
		bubbles: true
	});

	// not adding any text to the drag
	text.dispatchEvent(event);
	nextAnimationFrame();

	expect(ordered).toEqual([]);

	cleanup();
});
