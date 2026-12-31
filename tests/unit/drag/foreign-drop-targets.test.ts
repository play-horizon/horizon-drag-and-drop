/**
 * Unit tests of drop targets nested with ones this library doesn't know.
 * @module
 */
import { afterEach, expect, test } from 'vitest';
import { fireEvent } from '@testing-library/dom';

import { combine } from '../../../src/combine.ts';
import { draggable, dropTargetForElements } from '../../../src/element/adapter.ts';
import { dropTargetForExternal } from '../../../src/external/drop-target-for-external.ts';
import { dropTargetForTextSelection } from '../../../src/text-selection/drop-target-for-text-selection.ts';
import { appendToBody, getBubbleOrderedTree, getElements, reset, userEvent } from '../harness.ts';

afterEach(reset);

/** Drags over `inner`, a child of a drop target, and tells whether that target hears of it. */
function isParentEntered(inner: HTMLElement, parent: HTMLElement): boolean {
	const [card] = getElements('div');
	let isEntered = false;
	const cleanup = combine(
		appendToBody(parent, card),
		draggable({ element: card }),
		dropTargetForElements({
			element: parent,
			onDragEnter: () => {
				isEntered = true;
			}
		})
	);
	userEvent.lift(card);
	fireEvent.dragOver(inner);
	cleanup();
	return isEntered;
}

test("a drop target of the original doesn't hide the ones it is in", () => {
	const [inner, parent] = getBubbleOrderedTree();
	inner.setAttribute('data-drop-target-for-element', 'true');

	expect(isParentEntered(inner, parent)).toBe(true);
});

test('drop targets are marked with a name of this package', () => {
	const [element, external, textSelection] = getElements('div');
	const cleanup = combine(
		dropTargetForElements({ element }),
		dropTargetForExternal({ element: external }),
		dropTargetForTextSelection({ element: textSelection })
	);

	expect(
		[element, external, textSelection].flatMap((target) => target.getAttributeNames())
	).toEqual([
		'data-horizon-drag-and-drop-target-for-element',
		'data-horizon-drag-and-drop-target-for-external',
		'data-horizon-drag-and-drop-target-for-text-selection'
	]);

	cleanup();
});
