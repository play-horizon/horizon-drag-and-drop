/**
 * What the unit tests of automatic scrolling share: drags on Vitest's clock, which moves the time and the
 * animation frames together, and elements that scroll.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { fireEvent } from '@testing-library/dom';
import assert from 'node:assert/strict';
import { vi } from 'vitest';

import type { Axis, Edge } from '../../../src/auto-scroll/types.ts';
import type { Input, Position } from '../../../src/types.ts';
import { firePointer, getDefaultInput, getRect } from '../harness.ts';

export {
	appendToBody,
	getBubbleOrderedPath,
	getBubbleOrderedTree,
	getRect,
	reset,
	setElementFromPoint,
	setElementFromPointWithPath
} from '../harness.ts';

export function tryGetRect(box: Partial<Parameters<typeof getRect>[0]>): DOMRect {
	const { top, right, bottom, left } = box;
	assert(typeof top === 'number');
	assert(typeof right === 'number');
	assert(typeof bottom === 'number');
	assert(typeof left === 'number');

	return getRect({ top, right, bottom, left });
}

export const userEvent = {
	lift(target: HTMLElement, input?: Partial<Input>): void {
		const final: Input = { ...getDefaultInput(), ...input };
		// accurate representation of events:
		firePointer.down(target, final);
		firePointer.move(target, { ...final, clientX: final.clientX + 10 });

		// will fire `onGenerateDragPreview`
		fireEvent.dragStart(target, final);
		firePointer.cancel(target, final);

		// after an animation frame we fire `onDragStart`
		advanceTimersToNextFrame();
	},
	drop(target: Element): void {
		fireEvent.drop(target);
	}
};

/** Gives a window what jsdom lacks: a size, and `scrollBy`, whose `scroll` event comes in a later task. */
export function makeScrollable(view: Window & typeof globalThis): void {
	Object.defineProperties(view.document.documentElement, {
		clientWidth: { value: 1024 },
		clientHeight: { value: 768 }
	});
	view.Element.prototype.scrollBy = function (this: Element, change) {
		const { left = 0, top = 0 } = change as ScrollToOptions;
		setTimeout(() => {
			const before = { left: this.scrollLeft, top: this.scrollTop };
			this.scrollLeft = clamp(before.left + left, this.scrollWidth - this.clientWidth);
			this.scrollTop = clamp(before.top + top, this.scrollHeight - this.clientHeight);
			if (this.scrollLeft !== before.left || this.scrollTop !== before.top) {
				this.dispatchEvent(new view.Event('scroll'));
			}
		});
	};
}

function clamp(value: number, max: number): number {
	return Math.max(0, Math.min(value, max));
}

makeScrollable(window);

/** Release a pending scrollBy (they are scheduled for the next task) */
export function stepScrollBy(): void {
	vi.advanceTimersByTime(1);
}

/** Runs the next animation frame, 16 ms after the one before. */
export function advanceTimersToNextFrame(): void {
	vi.advanceTimersToNextFrame();
}

type BasicElementArgs = {
	width: number;
	height: number;
	x?: number;
	y?: number;
	id?: string;
};
export function setupNestedScrollContainers(bubbleOrdered: BasicElementArgs[]): HTMLElement[] {
	// argument validation
	for (let i = 0; i < bubbleOrdered.length - 1; i++) {
		const current = bubbleOrdered[i];
		const parent = bubbleOrdered[i + 1];

		assert(
			current.height >= parent.height,
			`validation error: a child's height (${current.height}) was bigger than it's parent (${current.height})`
		);

		assert(
			current.width >= parent.width,
			`validation error: a child's width (${current.width}) was bigger than it's parent (${current.width})`
		);
	}

	type Item = { args: BasicElementArgs; element: HTMLElement };

	// Making all elements first so we can link everything correctly.
	const items: Item[] = bubbleOrdered.map((args): Item => ({
		args,
		element: document.createElement('div')
	}));

	for (let i = 0; i < items.length; i++) {
		const item = items[i];
		const parent: Item | undefined = items[i + 1];
		const isInnerMost = i === 0;

		// Establish parent relationship
		if (parent) {
			parent.element.appendChild(item.element);
		}

		// helpful for logging
		item.element.id = item.args.id ?? `element-index-${i}-in-${items.length - 1}`;

		Object.assign(item.element.style, {
			// enabling scrolling in both directions if not the inner most
			overflowX: isInnerMost ? undefined : 'auto',
			overflowY: isInnerMost ? undefined : 'auto',
			height: `${item.args.height}px`,
			width: `${item.args.width}px`
		});

		item.element.getBoundingClientRect = () => {
			// for simplicity, all elements are currently drawn from 0,0
			const start: Position = {
				x: item.args.x ?? 0,
				y: item.args.y ?? 0
			};
			const box = DOMRect.fromRect({
				x: start.x,
				y: start.y,
				width: item.args.width,
				height: item.args.height
			});

			if (!parent) {
				return box;
			}

			// The border box of an element will be shifted by:
			// 1. the scroll of a parent
			// 2. changes in the x/y of the parent

			const parentRect = parent.element.getBoundingClientRect();

			// What is the difference between the original parent.getBoundingClientRect() and where it is now?
			// Given that we know an element is always starting at `x: 0, y: 0`, the value of `x` and `y` can
			// only have changed if a parent was scrolled
			const parentChange: Position = {
				x: parentRect.x,
				y: parentRect.y
			};

			const shiftedByParents = DOMRect.fromRect({
				x: box.x - parent.element.scrollLeft + parentChange.x,
				y: box.y - parent.element.scrollTop + parentChange.y,
				width: box.width,
				height: box.height
			});

			return shiftedByParents;
		};

		// scroll properties will be based on children
		// TODO: could find the maximum height of any child
		const child: Item | undefined = items[i - 1];

		Object.defineProperties(item.element, {
			scrollHeight: {
				value: child ? child.args.height : item.args.height,
				writable: false
			},
			scrollWidth: {
				value: child ? child.args.width : item.args.width,
				writable: false
			}
		});

		// Note: these only measure paddingBox, but we are
		// not currently using borders so we are all good
		Object.defineProperties(item.element, {
			clientHeight: {
				value: item.args.height,
				writable: false
			},
			clientWidth: {
				value: item.args.width,
				writable: false
			}
		});
	}

	return items.map((item) => item.element);
}

export function setupBasicScrollContainer({
	scrollContainer = { width: 1000, height: 1000 },
	child = { width: 10000, height: 10000 }
}: {
	scrollContainer?: { width: number; height: number };
	child?: { width: number; height: number };
} = {}): { parentScrollContainer: HTMLElement; child: HTMLElement } {
	const elements = setupNestedScrollContainers([child, scrollContainer]);
	return {
		child: elements[0],
		parentScrollContainer: elements[1]
	};
}

export type Point = Position & { label: string };
export function getInsidePoints(rect: DOMRect): Point[] {
	return [
		{ label: 'top left', x: rect.left, y: rect.top },
		{ label: 'top right', x: rect.right, y: rect.top },
		{ label: 'bottom right', x: rect.right, y: rect.bottom },
		{ label: 'bottom left', x: rect.left, y: rect.bottom },
		{
			label: 'center',
			x: rect.left + rect.width / 2,
			y: rect.top + rect.height / 2
		}
	];
}

export function getOutsidePoints(rect: DOMRect): Point[] {
	return [
		{ label: 'left of top left', x: rect.left - 1, y: rect.top },
		{ label: 'top of top left', x: rect.left, y: rect.top - 1 },
		{ label: 'right of top right', x: rect.right + 1, y: rect.top },
		{ label: 'top of top right', x: rect.right, y: rect.top - 1 },
		{ label: 'right of bottom right', x: rect.right + 1, y: rect.bottom },
		{ label: 'bottom of bottom right', x: rect.right, y: rect.bottom + 1 },
		{ label: 'left of bottom left', x: rect.left - 1, y: rect.bottom },
		{ label: 'bottom of bottom left', x: rect.left, y: rect.bottom + 1 }
	];
}

export const mainAxisForSide: { [T in Edge]: Axis } = {
	bottom: 'vertical',
	top: 'vertical',
	left: 'horizontal',
	right: 'horizontal'
};

export type AxisScroll = Record<Axis, number>;
export type AxisMovement = Record<Axis, boolean>;
export type Event = { type: string } & Partial<AxisMovement>;
export type Scenario = {
	label: string;
	startPosition: Position;
	endPosition: Position;
	expectedMovement: AxisMovement;
};

export function getScenarios(rect: DOMRect, offset: number = 0): Scenario[] {
	return [
		{
			label: 'top left',
			startPosition: {
				x: rect.left,
				y: rect.top
			},
			endPosition: {
				x: rect.left - offset,
				y: rect.top - offset
			},
			expectedMovement: { horizontal: true, vertical: true }
		},
		{
			label: 'top',
			startPosition: {
				x: rect.left + rect.width / 2,
				y: rect.top
			},
			endPosition: {
				x: rect.left + rect.width / 2,
				y: rect.top - offset
			},
			expectedMovement: { horizontal: false, vertical: true }
		},
		{
			label: 'top right',
			startPosition: {
				x: rect.right,
				y: rect.top
			},
			endPosition: {
				x: rect.right + offset,
				y: rect.top - offset
			},
			expectedMovement: { horizontal: true, vertical: true }
		},
		{
			label: 'right',
			startPosition: {
				x: rect.right,
				y: rect.top + rect.height / 2
			},
			endPosition: {
				x: rect.right + offset,
				y: rect.top + rect.height / 2
			},
			expectedMovement: { horizontal: true, vertical: false }
		},
		{
			label: 'bottom right',
			startPosition: {
				x: rect.right,
				y: rect.bottom
			},
			endPosition: {
				x: rect.right + offset,
				y: rect.bottom + offset
			},
			expectedMovement: { horizontal: true, vertical: true }
		},
		{
			label: 'bottom',
			startPosition: {
				x: rect.left + rect.width / 2,
				y: rect.bottom
			},
			endPosition: {
				x: rect.left + rect.width / 2,
				y: rect.bottom + offset
			},
			expectedMovement: { horizontal: false, vertical: true }
		},
		{
			label: 'bottom left',
			startPosition: {
				x: rect.left,
				y: rect.bottom
			},
			endPosition: {
				x: rect.left - offset,
				y: rect.bottom + offset
			},
			expectedMovement: { horizontal: true, vertical: true }
		},
		{
			label: 'left',
			startPosition: {
				x: rect.left,
				y: rect.top + rect.height / 2
			},
			endPosition: {
				x: rect.left - offset,
				y: rect.top + rect.height / 2
			},
			expectedMovement: { horizontal: true, vertical: false }
		}
	];
}

export function getAxisScroll(container: HTMLElement): AxisScroll {
	return {
		horizontal: container.scrollLeft,
		vertical: container.scrollTop
	};
}

export function hasAxisScrolled(container: HTMLElement, previousScroll: AxisScroll): AxisMovement {
	return {
		horizontal: container.scrollLeft !== previousScroll.horizontal,
		vertical: container.scrollTop !== previousScroll.vertical
	};
}

export function isExpectingScrollEvent(movement: AxisMovement): boolean {
	return Object.values(movement).some(Boolean);
}

export function getExpectedEvents(movement: AxisMovement): Event[] {
	return isExpectingScrollEvent(movement)
		? [
				{
					type: 'scroll event',
					...movement
				}
			]
		: [];
}
