/**
 * What the unit tests of the honey pot share.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import assert from 'node:assert/strict';

const honeyPotSelector = '[data-horizon-drag-and-drop-honey-pot]';

export function findHoneyPot(): Element | null {
	return document.querySelector(honeyPotSelector);
}

export function getHoneyPot(): HTMLElement {
	const possible = document.querySelectorAll(honeyPotSelector);
	assert(possible.length !== 0, `No honey pot element found`);
	assert(possible.length === 1, `Multiple honey pot elements found (expected 1)`);

	const [element] = possible;
	assert(element instanceof HTMLElement, 'Honey pot is not a HTMLElement');
	return element;
}
