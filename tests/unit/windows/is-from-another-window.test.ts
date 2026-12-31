/**
 * Unit tests of is-from-another-window.ts.
 * @module
 */
import { afterEach, beforeEach, expect, it } from 'vitest';

import { isFromAnotherWindow } from '../../../src/windows/is-from-another-window.ts';
import { openWindow, type SecondWindow } from './harness.ts';

let second: SecondWindow;

beforeEach(() => {
	second = openWindow();
});

afterEach(() => second.close());

it('tells the nodes of a window from those of another', () => {
	const inSecond = second.add('div');

	expect(isFromAnotherWindow(window, document.body)).toBe(false);
	expect(isFromAnotherWindow(window, inSecond)).toBe(true);
	expect(isFromAnotherWindow(second.view, inSecond)).toBe(false);
});

it('says that an element of another site, which refuses to be read, is of another window', () => {
	const refuse = (): never => {
		throw new Error('Permission denied to access property "nodeType"');
	};
	const element = new Proxy(document.createElement('div'), { get: refuse, has: refuse });

	expect(isFromAnotherWindow(window, element)).toBe(true);
});
