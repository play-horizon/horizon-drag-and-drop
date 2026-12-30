/**
 * Whether an element is the honey pot.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { honeyPotDataAttribute } from './honey-pot-data-attribute.ts';

export function isHoneyPotElement(target: EventTarget | null): boolean {
	return target instanceof Element && target.hasAttribute(honeyPotDataAttribute);
}
