/**
 * Unit tests of automatic scrolling when the drag goes through several windows, or when an element is
 * registered for several kinds of drag. The clock stands still, so that each frame scrolls by the
 * least there is: one pixel.
 * @module
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import {
	autoScrollForElements,
	autoScrollWindowForElements,
	unsafeOverflowAutoScrollForElements
} from '../../../src/auto-scroll/element.ts';
import { autoScrollForExternal } from '../../../src/auto-scroll/external.ts';
import { combine } from '../../../src/combine.ts';
import { draggable, dropTargetForElements } from '../../../src/element/index.ts';
import type { CleanupFn } from '../../../src/types.ts';
import { nextAnimationFrame } from '../animation-frames.ts';
import { reset, setBoundingClientRect } from '../harness.ts';
import { fireDrag, lift, moveOver, openWindow, type SecondWindow } from '../windows/harness.ts';
import { makeScrollable } from './harness.ts';

const nearBottom = { x: 50, y: 95 };
const pastBottom = { x: 50, y: 105 };
let second: SecondWindow;
let cleanups: CleanupFn[];

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date', 'setTimeout'] });
	second = openWindow();
	makeScrollable(second.view as Window & typeof globalThis);
	cleanups = [];
});

afterEach(() => {
	reset();
	combine(...cleanups)();
	second.close();
	document.body.replaceChildren();
	document.elementsFromPoint = () => [];
	vi.useRealTimers();
});

/** An element of 100 by 100 pixels at the top left of its window, with 1000 pixels to scroll. */
function addList(view: Window): HTMLElement {
	const element = view.document.createElement('div');
	element.style.overflow = 'auto';
	view.document.body.append(element);
	setBoundingClientRect(element, new DOMRect(0, 0, 100, 100));
	Object.defineProperties(element, {
		clientHeight: { value: 100 },
		scrollHeight: { value: 1000 }
	});
	return element;
}

/** Makes an element one to drag and to drop on, that the pointer is over in its window. */
function putUnderPointer(element: HTMLElement): void {
	element.ownerDocument.elementsFromPoint = () => [element];
	cleanups.push(combine(draggable({ element }), dropTargetForElements({ element })));
}

function addListUnderPointer(view: Window): HTMLElement {
	const list = addList(view);
	putUnderPointer(list);
	cleanups.push(autoScrollForElements({ element: list }));
	return list;
}

/** Runs frames of a window, each with the scrolling it asks for. */
function runFrames(view: Window, count: number): void {
	for (let frame = 0; frame < count; frame++) {
		nextAnimationFrame(view);
		vi.runAllTimers();
	}
}

it.each(['main', 'second'])(
	'scrolls the list of the window entered, and no more the one left (from the %s window)',
	(from) => {
		const [left, entered] = from === 'main' ? [window, second.view] : [second.view, window];
		const leftList = addListUnderPointer(left);
		const enteredList = addListUnderPointer(entered);

		lift(leftList, nearBottom);
		// the first frame only tells how long the next one lasts
		runFrames(left, 3);
		expect([leftList.scrollTop, enteredList.scrollTop]).toEqual([2, 0]);

		moveOver(enteredList, nearBottom);
		runFrames(entered, 3);
		runFrames(left, 3);
		expect([leftList.scrollTop, enteredList.scrollTop]).toEqual([2, 3]);

		fireDrag(enteredList, 'drop', nearBottom);
		runFrames(entered, 3);
		expect(enteredList.scrollTop).toBe(3);
	}
);

it.each([
	['over', { y: 95 }, autoScrollForElements],
	[
		'past the edge of',
		{ y: 105 },
		(args: { element: HTMLElement }) =>
			unsafeOverflowAutoScrollForElements({
				...args,
				getOverflow: () => ({ forBottomEdge: { bottom: 50 } })
			})
	]
])('scrolls with the pointer %s the only element registered in a window', (_, { y }, register) => {
	const source = addListUnderPointer(window);
	const list = addList(second.view);
	const underPointer = y < 100 ? list : second.view.document.body;
	second.view.document.elementsFromPoint = () => [underPointer];
	cleanups.push(register({ element: list }));

	lift(source, { x: 50, y: 50 });
	moveOver(underPointer, { x: 50, y });
	runFrames(second.view, 2);

	expect(list.scrollTop).toBe(2);
});

it('goes on once the pointer has left every window', () => {
	const list = addListUnderPointer(window);

	lift(list, nearBottom);
	fireDrag(list, 'dragleave');
	runFrames(window, 3);

	expect(list.scrollTop).toBe(2);
});

it('goes on in the window entered after the one the pointer was in closed', () => {
	const list = addListUnderPointer(window);
	const secondList = addListUnderPointer(second.view);

	lift(list, nearBottom);
	moveOver(secondList, nearBottom);
	second.close();
	moveOver(list, nearBottom);
	runFrames(window, 3);

	expect(list.scrollTop).toBe(3);
});

it('scrolls the window the pointer is in', () => {
	const source = addList(window);
	const target = addList(second.view);
	[source, target].forEach(putUnderPointer);
	const pages = [document.documentElement, second.view.document.documentElement];
	for (const page of pages) {
		Object.defineProperty(page, 'scrollHeight', { value: 7680, configurable: true });
	}
	cleanups.push(autoScrollWindowForElements());

	lift(source, { x: 500, y: 760 });
	runFrames(window, 2);
	expect(pages.map((page) => page.scrollTop)).toEqual([1, 0]);

	moveOver(target, { x: 500, y: 760 });
	runFrames(second.view, 2);
	expect(pages.map((page) => page.scrollTop)).toEqual([1, 2]);

	document.documentElement.scrollTop = 0;
});

it('scrolls past its edges only an element of the window the pointer is in', () => {
	const lists = [addList(window), addList(second.view)];
	cleanups.push(
		...lists.map((element) =>
			unsafeOverflowAutoScrollForElements({
				element,
				getOverflow: () => ({ forBottomEdge: { bottom: 50 } })
			})
		)
	);
	const source = window.document.createElement('div');
	document.body.append(source);
	putUnderPointer(source);
	const besideList = second.add('div');
	putUnderPointer(besideList);

	lift(source, { x: 500, y: 500 });
	moveOver(besideList, pastBottom);
	runFrames(second.view, 2);

	expect(lists.map((list) => list.scrollTop)).toEqual([0, 2]);
});

it('scrolls a list that holds an element registered for another kind of drag', () => {
	const list = addListUnderPointer(window);
	const inner = document.createElement('div');
	inner.style.overflow = 'auto';
	list.append(inner);
	document.elementsFromPoint = () => [inner, list];
	cleanups.push(autoScrollForExternal({ element: inner }));

	lift(list, nearBottom);
	runFrames(window, 2);

	expect(list.scrollTop).toBe(1);
});

it('still scrolls a list whose registration for another kind of drag has ended', () => {
	const list = addListUnderPointer(window);
	autoScrollForExternal({ element: list })();

	lift(list, nearBottom);
	runFrames(window, 2);

	expect(list.scrollTop).toBe(1);
});
