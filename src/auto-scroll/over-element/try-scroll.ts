/**
 * Scrolls the elements the pointer is over, from the inside out, then the window.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { AllDragTypes, Input } from '../../types.ts';

import type {
	AllowedAxis,
	ElementAutoScrollArgs,
	ElementGetFeedbackArgs,
	EngagementHistoryEntry,
	InternalConfig,
	WindowAutoScrollArgs
} from '../types.ts';
import { getInternalConfig } from '../configuration.ts';
import { markAndGetEngagement } from '../engagement-history.ts';
import { getScrollBy } from './get-scroll-by.ts';

type AvailableScrollDirection = { top: boolean; left: boolean };

function isScrollingAvailable(value: AvailableScrollDirection): boolean {
	return Boolean(value.top || value.left);
}

/** The element, or the nearest one it is in, registered for this kind of drag, and its registrations. */
function findContainer<DragType extends AllDragTypes>(
	target: Element | null,
	findEntries: (element: Element) => ElementAutoScrollArgs<DragType>[]
): { element: Element; entries: ElementAutoScrollArgs<DragType>[] } | null {
	for (let element = target; element; element = element.parentElement) {
		const entries = findEntries(element);
		if (entries.length) {
			return { element, entries };
		}
	}
	return null;
}

function tryScrollElements<DragType extends AllDragTypes>({
	target,
	input,
	source,
	findEntries,
	timeSinceLastFrame,
	available = { top: true, left: true }
}: {
	target: Element | null;
	input: Input;
	source: DragType['payload'];
	timeSinceLastFrame: number;
	findEntries: (element: Element) => ElementAutoScrollArgs<DragType>[];
	available?: AvailableScrollDirection;
}): AvailableScrollDirection {
	// we cannot do any more scrolling
	if (!isScrollingAvailable(available)) {
		return available;
	}

	const container = findContainer(target, findEntries);

	// cannot find any more scroll containers
	if (!container) {
		return available;
	}

	const { element, entries } = container;

	function continueSearchUp() {
		return tryScrollElements({
			target: element.parentElement,
			findEntries,
			source,
			timeSinceLastFrame,
			input,
			available
		});
	}

	const feedback: ElementGetFeedbackArgs<DragType> = {
		input,
		source,
		element
	};

	// an element scrolls once, for the first registration that allows it
	const entry = entries.find((entry) => !entry.canScroll || entry.canScroll(feedback));

	// Engagement is not marked if scrolling is explicitly not allowed
	if (!entry) {
		return continueSearchUp();
	}

	// Marking engagement even if no edges are scrollable.
	// We are marking engagement as soon as the element is scrolled over
	const engagement = markAndGetEngagement(element);

	const config: InternalConfig = getInternalConfig(entry.getConfiguration?.(feedback));

	const allowedAxis: AllowedAxis = entry.getAllowedAxis?.(feedback) ?? 'all';

	const scrollBy = getScrollBy({
		element,
		engagement,
		input,
		timeSinceLastFrame,
		allowedAxis,
		config
	});

	// Only allow scrolling in directions that have not already been used
	const scroll = { top: 0, left: 0 };

	if (available.top && scrollBy.top !== 0) {
		scroll.top = scrollBy.top;
		// can no longer scroll on the top after this
		available.top = false;
	}

	if (available.left && scrollBy.left !== 0) {
		scroll.left = scrollBy.left;
		// can no longer scroll on the left after this
		available.left = false;
	}

	// Only scroll if there is something to scroll
	if (scroll.top !== 0 || scroll.left !== 0) {
		element.scrollBy(scroll);
	}

	return continueSearchUp();
}

function tryScrollWindow<DragType extends AllDragTypes>({
	view,
	input,
	timeSinceLastFrame,
	available,
	source,
	entries
}: {
	view: Window;
	input: Input;
	timeSinceLastFrame: number;
	available: AvailableScrollDirection;
	source: DragType['payload'];
	entries: WindowAutoScrollArgs<DragType>[];
}): void {
	const element = view.document.documentElement;

	const feedback: ElementGetFeedbackArgs<DragType> = {
		input,
		source,
		element
	};

	for (const entry of entries) {
		// this entry is not allowing scrolling, we need to look for another
		if (entry.canScroll && !entry.canScroll(feedback)) {
			continue;
		}

		// Note: if we had an event for when the user is leaving a tab
		// we _could_ conceptually reset the engagement
		const engagement: EngagementHistoryEntry = markAndGetEngagement(element);

		const config: InternalConfig = getInternalConfig(entry.getConfiguration?.(feedback));

		const allowedAxis: AllowedAxis = entry.getAllowedAxis?.(feedback) ?? 'all';

		const scrollBy = getScrollBy({
			element,
			engagement,
			input,
			config,
			allowedAxis,
			getRect: (element: Element) =>
				DOMRect.fromRect({
					y: 0,
					x: 0,
					width: element.clientWidth,
					height: element.clientHeight
				}),
			timeSinceLastFrame
		});

		const scroll = {
			top: available.top ? scrollBy.top : 0,
			left: available.left ? scrollBy.left : 0
		};

		// only trigger a scroll if we are actually scrolling
		if (scroll.top !== 0 || scroll.left !== 0) {
			element.scrollBy(scroll);
		}

		// We only want the window to scroll once
		break;
	}
}

export function tryScroll<DragType extends AllDragTypes>({
	view,
	input,
	findEntries,
	timeSinceLastFrame,
	source,
	getWindowScrollEntries,
	underUsersPointer
}: {
	view: Window;
	input: Input;
	timeSinceLastFrame: number;
	source: DragType['payload'];
	findEntries: (element: Element) => ElementAutoScrollArgs<DragType>[];
	getWindowScrollEntries: () => WindowAutoScrollArgs<DragType>[];
	underUsersPointer: Element | null;
}): void {
	// We are matching browser behaviour and scrolling inner elements
	// before outer ones. So we try to scroll scroller containers before
	// the window.
	const remainder: AvailableScrollDirection = tryScrollElements({
		target: underUsersPointer,
		timeSinceLastFrame,
		input,
		source,
		findEntries
	});

	// Check if we can do any window scrolling
	if (!isScrollingAvailable(remainder)) {
		return;
	}

	tryScrollWindow({
		view,
		input,
		source,
		entries: getWindowScrollEntries(),
		timeSinceLastFrame,
		available: remainder
	});
}
