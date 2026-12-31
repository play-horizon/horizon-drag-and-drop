/**
 * Unit tests of the live region of each window.
 * @module
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { announceDelay } from '../../../src/live-region/announce-delay.ts';
import { announce, cleanup } from '../../../src/live-region/index.ts';
import { trackWindowOf } from '../../../src/windows/tracked-windows.ts';
import { openWindow, type SecondWindow } from '../windows/harness.ts';

let second: SecondWindow;

beforeEach(() => {
	vi.useFakeTimers();
	second = openWindow();
	trackWindowOf(second.add('div'));
});

afterEach(() => {
	cleanup();
	second.close();
	vi.useRealTimers();
	vi.restoreAllMocks();
});

function focusOn(focused: Document | undefined): void {
	for (const ownerDocument of [document, second.view.document]) {
		vi.spyOn(ownerDocument, 'hasFocus').mockReturnValue(ownerDocument === focused);
	}
}

/** What the live region of each window says, `undefined` for a window that has none. */
function readMessages(): (string | null | undefined)[] {
	return [document, second.view.document].map(
		({ body }) => body.querySelector('[role="status"]')?.textContent
	);
}

it('speaks in the window that has the focus', () => {
	focusOn(second.view.document);
	announce('in the second one');
	expect(readMessages()).toEqual(['', '']);
	vi.runAllTimers();
	expect(readMessages()).toEqual(['', 'in the second one']);

	focusOn(document);
	announce('in the main one');
	vi.runAllTimers();
	expect(readMessages()).toEqual(['in the main one', '']);
});

it('follows the focus while the message waits', () => {
	focusOn(document);
	announce('dropped in the second one');
	focusOn(second.view.document);
	vi.runAllTimers();

	expect(readMessages()).toEqual(['', 'dropped in the second one']);
});

it('speaks in the main window when none has the focus', () => {
	focusOn(undefined);
	announce('a message');
	vi.runAllTimers();

	expect(readMessages()).toEqual(['a message', '']);
});

it('empties the live region first, so that the same message is spoken again', () => {
	focusOn(document);
	announce('moved');
	vi.runAllTimers();
	announce('moved');
	expect(readMessages()).toEqual(['', '']);

	vi.advanceTimersByTime(announceDelay);
	expect(readMessages()).toEqual(['moved', '']);
});

it('is removed from every window', () => {
	announce('a message');
	cleanup();

	expect(readMessages()).toEqual([undefined, undefined]);
	expect(vi.getTimerCount()).toBe(0);
});

it('speaks in the main window when the other one closes while the message waits', () => {
	focusOn(second.view.document);
	announce('a message');
	second.close();
	vi.runAllTimers();

	expect(document.querySelector('[role="status"]')?.textContent).toBe('a message');
});
