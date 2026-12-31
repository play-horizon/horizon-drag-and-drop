/**
 * Unit tests of the honey pot: text selection adapter.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, it } from 'vitest';
import { fireEvent } from '@testing-library/dom';

import { dropTargetForTextSelection } from '../../../src/text-selection/drop-target-for-text-selection.ts';
import type { Position } from '../../../src/types.ts';
import { combine } from '../../../src/combine.ts';
import { appendToBody, firePointer, getBubbleOrderedTree, nativeDrag, reset } from '../harness.ts';
import { findHoneyPot, getHoneyPot } from './harness.ts';

// The text adapter behaviour should be exactly the same as the element
// adapter in all the other text files.This test just checks that the
// text adapter is wired up correctly, but doesn't test the full range
// of honey pot behaviors

afterEach(reset);

it('should work between multiple drag operations (success)', () => {
	const [child, parent] = getBubbleOrderedTree('div');
	// @ts-expect-error - TS18048 - Value may be undefined.
	child.textContent = 'Hello world';
	const ordered: string[] = [];
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(parent),
		dropTargetForTextSelection({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: parent,
			onDragStart: () => ordered.push('dropTarget:start'),
			onDragEnter: () => ordered.push('dropTarget:enter'),
			onDragLeave: () => ordered.push('dropTarget:leave'),
			onDrop: () => ordered.push('dropTarget:drop')
		})
	);

	for (let i = 0; i < 5; i++) {
		const move: Position = {
			x: i + 3,
			y: i + 4
		};
		// @ts-expect-error - TS2345 - Value may be undefined.
		firePointer.down(child, { clientX: i + 1, clientY: i + 2 });
		// @ts-expect-error - TS2345 - Value may be undefined.
		firePointer.move(child, { clientX: move.x, clientY: move.y });

		// @ts-expect-error - TS2322 - Value may be undefined.
		nativeDrag.startTextSelectionDrag({ element: child });

		expect(findHoneyPot()).toBeTruthy();
		expect(ordered).toEqual(['dropTarget:start']);
		ordered.length = 0;

		// @ts-expect-error - TS2345 - Value may be undefined.
		fireEvent.drop(parent);

		expect(ordered).toEqual(['dropTarget:drop']);
		const honeyPot = getHoneyPot();
		// pulled back 1px
		expect(honeyPot.style.left).toBe(`${move.x - 1}px`);
		expect(honeyPot.style.top).toBe(`${move.y - 1}px`);
		ordered.length = 0;
	}

	cleanup();
});
