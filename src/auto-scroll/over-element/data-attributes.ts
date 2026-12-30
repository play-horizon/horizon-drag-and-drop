/**
 * The attribute that marks a scroll container.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { CleanupFn } from '../../types.ts';

export const dataAttribute = 'data-auto-scrollable';
export const selector: '[data-auto-scrollable="true"]' = `[${dataAttribute}="true"]`;

export function addScrollableAttribute(element: Element): CleanupFn {
	element.setAttribute(dataAttribute, 'true');
	return () => element.removeAttribute(dataAttribute);
}
