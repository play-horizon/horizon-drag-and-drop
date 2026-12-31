/**
 * Unit tests of automatic scrolling: an element registered several times, by a component and by the
 * page around it for example.
 * @module
 */
import { fireEvent } from '@testing-library/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { autoScrollForElements } from '../../../src/auto-scroll/over-element/for-elements.ts';
import { unsafeOverflowAutoScrollForElements } from '../../../src/auto-scroll/overflow/for-elements.ts';
import type { ElementAutoScrollArgs } from '../../../src/auto-scroll/types.ts';
import { draggable } from '../../../src/element/adapter.ts';
import type { CleanupFn, ElementDragType } from '../../../src/types.ts';
import {
	advanceTimersToNextFrame,
	appendToBody,
	reset,
	setElementFromPoint,
	setupBasicScrollContainer,
	userEvent
} from './harness.ts';

vi.useFakeTimers();

let cleanups: CleanupFn[] = [];

beforeEach(reset);

afterEach(() => {
	cleanups.forEach((cleanup) => cleanup());
	cleanups = [];
	vi.restoreAllMocks();
});

type Args = Omit<ElementAutoScrollArgs<ElementDragType>, 'element'>;

describe.each([
	{
		name: 'under the pointer',
		isPointerOver: true,
		register: (args: ElementAutoScrollArgs<ElementDragType>) => autoScrollForElements(args)
	},
	{
		name: 'past whose edge the pointer is',
		isPointerOver: false,
		register: (args: ElementAutoScrollArgs<ElementDragType>) =>
			unsafeOverflowAutoScrollForElements(
				// the same object, as it is shared between calls in a test
				Object.assign(args, {
					getOverflow: () => ({ forBottomEdge: { top: 0, right: 0, bottom: 100, left: 0 } })
				})
			)
	}
])('an element $name', ({ isPointerOver, register }) => {
	/**
	 * Registers the element with each of `registrations`, then drags to its bottom edge. The function it
	 * returns gives how many times the element is scrolled in the next frame.
	 */
	function drag(registrations: Args[]): { countScrolls: () => number; unregister: CleanupFn[] } {
		const { child, parentScrollContainer: element } = setupBasicScrollContainer();
		const unregister = registrations.map((args) => register(Object.assign(args, { element })));
		const over = isPointerOver ? child : document.body;
		cleanups.push(
			appendToBody(element),
			draggable({ element: child }),
			setElementFromPoint(over),
			...unregister
		);
		// the element is 1000 px wide and high, at the page's top left corner
		const pointer = { clientX: 500, clientY: isPointerOver ? 1000 : 1001 };
		userEvent.lift(child, pointer);
		fireEvent.dragOver(over, pointer);
		// the speed isn't known before a frame has passed
		advanceTimersToNextFrame();

		const scrollBy = vi.spyOn(element, 'scrollBy');
		return {
			countScrolls() {
				scrollBy.mockClear();
				advanceTimersToNextFrame();
				return scrollBy.mock.calls.length;
			},
			unregister
		};
	}

	it('scrolls when any registration allows it, whichever came first', () => {
		expect(drag([{ canScroll: () => false }, {}]).countScrolls()).toBe(1);
	});

	it('scrolls when the first registration allows it and a later one does not', () => {
		expect(drag([{}, { canScroll: () => false }]).countScrolls()).toBe(1);
	});

	it('does not scroll when no registration allows it', () => {
		const registrations = [{ canScroll: () => false }, { canScroll: () => false }];
		expect(drag(registrations).countScrolls()).toBe(0);
	});

	it('scrolls once, for the first registration that allows it', () => {
		const refused = vi.fn<() => 'all'>(() => 'all');
		const first = vi.fn<() => 'all'>(() => 'all');
		const second = vi.fn<() => 'all'>(() => 'all');
		const { countScrolls } = drag([
			{ canScroll: () => false, getAllowedAxis: refused },
			{ getAllowedAxis: first },
			{ getAllowedAxis: second }
		]);

		expect(countScrolls()).toBe(1);
		expect(refused).not.toHaveBeenCalled();
		expect(first).toHaveBeenCalled();
		expect(second).not.toHaveBeenCalled();
	});

	it.each([
		{ order: 'the first one first', indexes: [0, 1] },
		{ order: 'the last one first', indexes: [1, 0] }
	])('scrolls until the last registration is removed, $order', ({ indexes }) => {
		const { countScrolls, unregister } = drag([{}, {}]);

		unregister[indexes[0]!]!();
		// a second call changes nothing
		unregister[indexes[0]!]!();
		expect(countScrolls()).toBe(1);

		unregister[indexes[1]!]!();
		expect(countScrolls()).toBe(0);
	});

	it('tells apart two registrations made with the same object', () => {
		const args = {};
		const { countScrolls, unregister } = drag([args, args]);

		unregister[0]!();
		expect(countScrolls()).toBe(1);
	});
});
