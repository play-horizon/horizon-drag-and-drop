/**
 * Whether an element is the honey pot.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { isElement } from '../dom/node-types.ts';
import { honeyPotDataAttribute } from './honey-pot-data-attribute.ts';

export function isHoneyPotElement(target: EventTarget | null): boolean {
	return isElement(target) && target.hasAttribute(honeyPotDataAttribute);
}
