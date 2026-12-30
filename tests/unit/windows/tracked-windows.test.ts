/**
 * Unit tests of the tracked windows: what is bound in them, and when they close.
 * @module
 */
import { expect, it, vi } from 'vitest';
import {
	bindInEveryWindow,
	forgetClosedWindows,
	getWindowOf,
	getWindows,
	onWindowClose,
	trackWindowOf
} from '../../../src/windows/tracked-windows.ts';
import { openWindow } from './harness.ts';

it('should bind in the windows known already and in those that come later', () => {
	const bound: Window[] = [];
	const unbound: Window[] = [];
	const unbind = bindInEveryWindow((view) => {
		bound.push(view);
		return () => unbound.push(view);
	});
	expect(bound).toEqual([window]);

	const second = openWindow();
	const element = second.add('div');
	trackWindowOf(element);
	trackWindowOf(element);
	expect(bound).toEqual([window, second.view]);
	expect(getWindows()).toEqual([window, second.view]);

	unbind();
	expect(unbound).toEqual([window, second.view]);

	second.close();
	expect(unbound).toEqual([window, second.view]);
});

it('should forget a window that closes', () => {
	const second = openWindow();
	trackWindowOf(second.add('div'));
	const cleanup = vi.fn();
	const unbind = bindInEveryWindow(() => cleanup);
	const onClose = vi.fn();
	const stopListening = onWindowClose(onClose);

	second.close();

	expect(cleanup).toHaveBeenCalledTimes(1);
	expect(onClose).toHaveBeenCalledExactlyOnceWith(second.view);
	expect(getWindows()).toEqual([window]);

	unbind();
	stopListening();
});

it('should forget, once, a window that closed without telling its page', () => {
	const closed = openWindow();
	const open = openWindow();
	trackWindowOf(closed.add('div'));
	trackWindowOf(open.add('div'));
	const onClose = vi.fn();
	const stopListening = onWindowClose(onClose);

	closed.closeSilently();
	forgetClosedWindows();
	expect(onClose).toHaveBeenCalledExactlyOnceWith(closed.view);
	expect(getWindows()).toEqual([window, open.view]);

	closed.close();
	forgetClosedWindows();
	expect(onClose).toHaveBeenCalledTimes(1);

	stopListening();
	open.close();
});

it('should not track a window again once it closed', () => {
	const second = openWindow();
	const element = second.add('div');
	trackWindowOf(element);
	// as the code that hears of the end of the drag may do
	const stopListening = onWindowClose(() => trackWindowOf(element));

	second.close();
	trackWindowOf(element);

	expect(getWindows()).toEqual([window]);
	stopListening();
});

it('should keep a window whose page may be shown again', () => {
	const second = openWindow();
	trackWindowOf(second.add('div'));

	const event = new Event('pagehide');
	Object.defineProperty(event, 'persisted', { value: true });
	second.view.dispatchEvent(event);

	expect(getWindows()).toEqual([window, second.view]);
	second.close();
});

it("should count an element in no window as one of the page's own", () => {
	const template = document.createElement('template');
	template.innerHTML = '<p></p>';
	const paragraph = template.content.querySelector('p') as HTMLElement;

	trackWindowOf(paragraph);

	expect(getWindowOf(paragraph)).toBe(window);
	expect(getWindows()).toEqual([window]);
});
