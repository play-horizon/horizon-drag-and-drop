/**
 * Unit tests of the honey pot: get element from point without honey pot.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, it } from 'vitest';
import { nextAnimationFrame } from '../animation-frames.ts';
import { fireEvent } from '@testing-library/dom';

import { draggable, dropTargetForElements } from '../../../src/element/adapter.ts';
import { getElementFromPointWithoutHoneypot } from '../../../src/honey-pot/get-element-from-point-without-honey-pot.ts';
import { combine } from '../../../src/combine.ts';
import {
	appendToBody,
	firePointer,
	getBubbleOrderedPath,
	getElements,
	reset,
	setElementFromPointWithPath
} from '../harness.ts';
import { findHoneyPot, getHoneyPot } from './harness.ts';

afterEach(reset);

it('should return the second top most item if the top item is the honey pot', () => {
	const [element] = getElements('div');
	const ordered: string[] = [];
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(element),
		dropTargetForElements({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element,
			onGenerateDragPreview: () => ordered.push('dropTarget:preview'),
			onDragStart: () => ordered.push('dropTarget:start'),
			onDragEnter: () => ordered.push('dropTarget:enter'),
			onDragLeave: () => ordered.push('dropTarget:leave'),
			onDrop: () => ordered.push('dropTarget:drop')
		}),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element,
			onGenerateDragPreview: () => ordered.push('draggable:preview'),
			onDragStart: () => ordered.push('draggable:start'),
			onDropTargetChange: () => ordered.push('draggable:change'),
			onDrop: () => ordered.push('draggable:drop')
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	firePointer.down(element, { clientX: 1, clientY: 1 });
	// @ts-expect-error - TS2345 - Value may be undefined.
	firePointer.move(element, { clientX: 2, clientY: 2 });
	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragStart(element);
	// being accurate
	// @ts-expect-error - TS2345 - Value may be undefined.
	firePointer.cancel(element, { clientX: 0, clientY: 0 });

	expect(findHoneyPot()).toBeFalsy();
	expect(ordered).toEqual(['draggable:preview', 'dropTarget:preview']);
	ordered.length = 0;

	nextAnimationFrame();
	expect(ordered).toEqual(['draggable:start', 'dropTarget:start']);

	const honeyPot = getHoneyPot();

	// @ts-expect-error - TS2322 - Value may be undefined.
	const path = getBubbleOrderedPath([honeyPot, element]);
	// @ts-expect-error - TS2322 - Value may be undefined.
	setElementFromPointWithPath(getBubbleOrderedPath([honeyPot, element]));

	// actual test
	expect(getElementFromPointWithoutHoneypot(window, { x: 2, y: 2 })).toBe(element);
	// Enabling direct usage of `elementsFromPoint`
	expect(document.elementsFromPoint(2, 2)).toEqual(path);
	// Enabling direct usage of `elementFromPoint`
	expect(document.elementFromPoint(2, 2)).toBe(honeyPot);

	cleanup();
});
