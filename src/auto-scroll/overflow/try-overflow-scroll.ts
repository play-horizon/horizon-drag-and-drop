/**
 * Scrolls each element of the window whose zones the pointer is in, when it isn't over that
 * element.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { AllDragTypes, Input } from '../../types.ts';

import type { ElementGetFeedbackArgs } from '../types.ts';
import { getInternalConfig } from '../configuration.ts';
import { getScrollBy } from './get-scroll-by.ts';
import type { UnsafeOverflowAutoScrollArgs } from './types.ts';

export function tryOverflowScrollElements<DragType extends AllDragTypes>({
	input,
	source,
	entries,
	timeSinceLastFrame,
	underUsersPointer
}: {
	input: Input;
	timeSinceLastFrame: number;
	underUsersPointer: Element | null;
	source: DragType['payload'];
	entries: UnsafeOverflowAutoScrollArgs<DragType>[];
}): void {
	// For now we are auto scrolling any element that wants to.
	// Otherwise it's hard to know what should scroll first as we might
	// be scrolling elements that have no hierarchical relationship
	const scrolled = new Set<Element>();
	for (const entry of entries) {
		// an element scrolls once, for the first registration that allows it
		if (scrolled.has(entry.element)) {
			continue;
		}

		// "overflow" scrolling not relevant when directly over the element
		// "over element" scrolling is responsible for scrolling when over an element
		// 1. If we are over the element, then we want to exit and let the "overflow" scroller take over
		// 2. The overflow hitbox area for an edge actually stretches over the element
		//    This check is used to "mask" or "cut out" the element hitbox from the overflow hitbox
		if (entry.element.contains(underUsersPointer)) {
			continue;
		}

		const feedback: ElementGetFeedbackArgs<DragType> = {
			input,
			source,
			element: entry.element
		};

		// Scrolling not allowed for this entity
		// Note: not marking engagement if an entity is opting out of scrolling
		if (entry.canScroll && !entry.canScroll(feedback)) {
			continue;
		}
		scrolled.add(entry.element);

		const config = getInternalConfig(entry.getConfiguration?.(feedback));
		const allowedAxis = entry.getAllowedAxis?.(feedback) ?? 'all';

		const scrollBy = getScrollBy({
			entry,
			input,
			timeSinceLastFrame,
			allowedAxis,
			config
		});

		if (scrollBy) {
			entry.element.scrollBy(scrollBy);
		}
	}
}
