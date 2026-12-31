/**
 * Unit tests of drop targets nested with ones this library doesn't know: Pragmatic drag and drop's,
 * or a copy of an element.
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

test("a drop target of Pragmatic drag and drop doesn't hide the ones it is in", () => {
	const [inner, parent] = getBubbleOrderedTree();
	inner.setAttribute('data-drop-target-for-element', 'true');

	expect(isParentEntered(inner, parent)).toBe(true);
});

test("a copy of a drop target doesn't hide the ones it is in", () => {
	const [element, parent] = getElements('div');
	const cleanup = dropTargetForElements({ element });
	const copy = element.cloneNode() as HTMLElement;
	cleanup();
	parent.append(copy);

	expect(isParentEntered(copy, parent)).toBe(true);
});

test('the targets in and around a copy of a drop target both hear of a drop', () => {
	const [card] = getElements('div');
	const [inner, copy, outer] = getBubbleOrderedTree();
	copy.setAttribute('data-horizon-drag-and-drop-target-for-element', 'true');
	const ordered: string[] = [];
	let targets: Element[] = [];
	const cleanup = combine(
		appendToBody(outer, card),
		draggable({
			element: card,
			onDrop: ({ location }) => {
				targets = location.current.dropTargets.map(({ element }) => element);
			}
		}),
		dropTargetForElements({ element: inner, onDrop: () => ordered.push('inner') }),
		dropTargetForElements({ element: outer, onDrop: () => ordered.push('outer') })
	);

	userEvent.lift(card);
	fireEvent.dragOver(inner);
	fireEvent.drop(inner);

	expect(targets).toEqual([inner, outer]);
	expect(ordered).toEqual(['inner', 'outer']);

	cleanup();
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
