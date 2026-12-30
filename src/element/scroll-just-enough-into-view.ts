/**
 * Scrolls an element into view, by as little as possible.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
/**
 * Scroll an `element` just enough into view so that the element becomes totally visible.
 * If the element is already totally visible then no scrolling will occur.
 */
export function scrollJustEnoughIntoView({ element }: { element: Element }): void {
	element.scrollIntoView({
		block: 'nearest',
		inline: 'nearest'
	});
}
