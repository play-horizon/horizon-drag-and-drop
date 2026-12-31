/**
 * Unit tests of automatic scrolling: start.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { beforeEach, expect, it, vi } from 'vitest';
import { bind } from 'bind-event-listener';

import { draggable, dropTargetForElements } from '../../../../src/element/adapter.ts';
import { combine } from '../../../../src/combine.ts';

import { autoScrollForElements } from '../../../../src/auto-scroll/over-element/for-elements.ts';
import {
	advanceTimersToNextFrame,
	appendToBody,
	reset,
	setElementFromPoint,
	setupBasicScrollContainer,
	stepScrollBy,
	userEvent
} from '../harness.ts';

vi.useFakeTimers();

beforeEach(reset);

it('should start automatically scrolling when a drag starts', () => {
	const { child, parentScrollContainer } = setupBasicScrollContainer();
	const ordered: string[] = [];

	const cleanup = combine(
		appendToBody(parentScrollContainer),
		draggable({
			element: child,
			onDragStart: () => ordered.push('draggable:start')
		}),
		dropTargetForElements({
			element: child,
			onDragStart: () => ordered.push('dropTarget:start')
		}),
		autoScrollForElements({
			element: parentScrollContainer
		}),
		setElementFromPoint(child),
		bind(parentScrollContainer, {
			type: 'scroll',
			listener() {
				ordered.push(
					`scroll event {scrollLeft: ${parentScrollContainer.scrollLeft}, scrollTop: ${parentScrollContainer.scrollTop}}`
				);
			}
		})
	);

	// Scroll container is now looking over the center of the element
	parentScrollContainer.scrollTop = 500;
	parentScrollContainer.scrollLeft = 500;

	userEvent.lift(child, { clientX: 1, clientY: 1 });

	expect(ordered).toEqual(['draggable:start', 'dropTarget:start']);
	ordered.length = 0;

	// on first frame, there is no auto scroll as
	// we don't know what the scroll speed should be until
	// a single frame has passed
	advanceTimersToNextFrame();
	stepScrollBy();

	expect(ordered).toEqual([]);

	// Second frame: an auto scroll will occur
	advanceTimersToNextFrame();
	stepScrollBy();

	// Scroll backwards on both axis by 1px
	expect(ordered).toEqual(['scroll event {scrollLeft: 499, scrollTop: 499}']);

	cleanup();
});
