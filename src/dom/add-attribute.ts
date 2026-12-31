/**
 * Sets an attribute until its cleanup.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { type CleanupFn } from '../types.ts';

export function addAttribute(
	element: Element,
	{ attribute, value }: { attribute: string; value: string }
): CleanupFn {
	element.setAttribute(attribute, value);
	return () => element.removeAttribute(attribute);
}
