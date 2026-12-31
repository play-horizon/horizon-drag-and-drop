/**
 * Unit tests of dragged text selections: global event binding.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
// Note: not using '@testing-library/dom' in this file as it can
// add it's own "error" event listeners when other events are being fired
// This file uses vanilla event firing so that we are in total control

import { afterEach, beforeEach, expect, it, vi, type MockInstance } from 'vitest';
import { combine } from '../../../../src/combine.ts';
import { appendToBody, firePointer, getElements, nativeDrag, reset } from '../../harness.ts';

let windowAddEventListener: MockInstance;
let removeWindowEventListener: MockInstance;

vi.resetModules();

beforeEach(() => {
	windowAddEventListener = vi.spyOn(window, 'addEventListener');
	removeWindowEventListener = vi.spyOn(window, 'removeEventListener');
});

afterEach(() => {
	windowAddEventListener.mockRestore();
	removeWindowEventListener.mockRestore();
	vi.resetModules();
});

afterEach(reset);

const mountWindowEventListenerCount = 2;

it('should add event listeners when the module is imported', async () => {
	expect(windowAddEventListener).not.toHaveBeenCalled();

	await import('../../../../src/text-selection/index.ts');

	// initial listener
	expect(windowAddEventListener).toHaveBeenCalledTimes(mountWindowEventListenerCount);
});

it('should not add more event listeners when drop targets and monitors are added', async () => {
	expect(windowAddEventListener).not.toHaveBeenCalled();
	const { dropTargetForTextSelection, monitorForTextSelection } =
		await import('../../../../src/text-selection/index.ts');

	expect(windowAddEventListener).toHaveBeenCalledTimes(mountWindowEventListenerCount);

	const [paragraph] = getElements('p');
	// @ts-expect-error - TS18048 - Value may be undefined.
	paragraph.textContent = 'Hello world';
	const unbind = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(paragraph),
		dropTargetForTextSelection({
			element: paragraph
		}),
		monitorForTextSelection({})
	);

	expect(windowAddEventListener).toHaveBeenCalledTimes(mountWindowEventListenerCount);
	unbind();
});

it('should not remove initiating event listener when an only drop target is removed', async () => {
	const { dropTargetForTextSelection } = await import('../../../../src/text-selection/index.ts');

	// initial event listener added
	expect(windowAddEventListener).toHaveBeenCalledTimes(mountWindowEventListenerCount);
	// nothing removed
	expect(removeWindowEventListener).not.toHaveBeenCalled();

	const [paragraph] = getElements('p');
	// @ts-expect-error - TS18048 - Value may be undefined.
	paragraph.textContent = 'Hello world';
	const unbindA = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(paragraph),
		dropTargetForTextSelection({
			element: paragraph
		})
	);

	expect(windowAddEventListener).toHaveBeenCalledTimes(mountWindowEventListenerCount);
	// nothing removed yet
	expect(removeWindowEventListener).not.toHaveBeenCalled();

	unbindA();

	// still nothing removed
	expect(removeWindowEventListener).not.toHaveBeenCalled();
});

it('should bind event listeners needed for the drag only while dragging', async () => {
	const { dropTargetForTextSelection, monitorForTextSelection } =
		await import('../../../../src/text-selection/index.ts');
	const ordered: string[] = [];

	// no event listeners added or removed yet
	expect(windowAddEventListener).toHaveBeenCalledTimes(mountWindowEventListenerCount);

	expect(removeWindowEventListener).not.toHaveBeenCalled();

	const [paragraph] = getElements('p');
	// @ts-expect-error - TS18048 - Value may be undefined.
	paragraph.textContent = 'Hello world';
	const unbindA = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(paragraph),
		dropTargetForTextSelection({
			element: paragraph
		}),
		monitorForTextSelection({
			onDragStart: () => ordered.push('start'),
			onDrop: () => ordered.push('drop')
		})
	);

	// Note: Cannot reset the mock. It causes internal reference mismatches
	// addEventListener.mockReset();

	// let's start a drag
	nativeDrag.startTextSelectionDrag({
		// @ts-expect-error - TS2322 - Value may be undefined.
		element: paragraph
	});
	expect(ordered).toEqual(['start']);
	ordered.length = 0;

	// we expect that *new* event listeners have been added for the duration of a the drag
	const postLiftAddEventListenerCount =
		windowAddEventListener.mock.calls.length - mountWindowEventListenerCount;
	expect(postLiftAddEventListenerCount).toBeGreaterThan(0);
	expect(removeWindowEventListener).not.toHaveBeenCalled();

	// the pointer goes away from the end of the drag, so the honey pot is not under it and stays
	firePointer.move(document.body, { clientX: 100, clientY: 100 });

	// finish the drag
	window.dispatchEvent(new DragEvent('dragend', { cancelable: true, bubbles: true }));

	expect(ordered).toEqual(['drop']);

	// all drag event listeners removed
	expect(removeWindowEventListener).toHaveBeenCalledTimes(postLiftAddEventListenerCount);

	// post drop event listeners added for the honey pot
	const postDropAddEventListenerCount =
		windowAddEventListener.mock.calls.length -
		postLiftAddEventListenerCount -
		mountWindowEventListenerCount;

	expect(postDropAddEventListenerCount).toBeGreaterThan(0);

	// release honey pot fix
	firePointer.move(document.body);

	expect(removeWindowEventListener).toHaveBeenCalledTimes(
		postLiftAddEventListenerCount + postDropAddEventListenerCount
	);

	unbindA();
});

it('should keep dragging event listeners bound even if only drop target is removed mid drag', async () => {
	const { dropTargetForTextSelection, monitorForTextSelection } =
		await import('../../../../src/text-selection/index.ts');
	const ordered: string[] = [];

	// no event listeners added or removed yet
	expect(windowAddEventListener).toHaveBeenCalledTimes(mountWindowEventListenerCount);
	expect(removeWindowEventListener).not.toHaveBeenCalled();

	const [paragraph] = getElements('p');
	// @ts-expect-error - TS18048 - Value may be undefined.
	paragraph.textContent = 'Hello world';
	const unbindA = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(paragraph),
		dropTargetForTextSelection({
			element: paragraph,
			onDrop: () => ordered.push('dropTarget:drop')
		})
	);
	const unbindMonitor = monitorForTextSelection({
		onDragStart: () => ordered.push('monitor:start'),
		onDrop: () => ordered.push('monitor:drop')
	});

	// Note: Cannot reset the mock. It causes internal reference mismatches
	// addEventListener.mockReset();

	// let's start a drag
	nativeDrag.startTextSelectionDrag({
		// @ts-expect-error - TS2322 - Value may be undefined.
		element: paragraph
	});
	expect(ordered).toEqual(['monitor:start']);
	ordered.length = 0;

	// we expect that *new* event listeners have been added for the duration of a the drag
	const postLiftAddEventListenerCount =
		windowAddEventListener.mock.calls.length - mountWindowEventListenerCount;
	expect(postLiftAddEventListenerCount).toBeGreaterThan(0);
	expect(removeWindowEventListener).not.toHaveBeenCalled();

	// unbinding the only drop target during the drag
	unbindA();
	// our drag initiation drag listener is still active (we no longer tie it to drop targets)
	expect(removeWindowEventListener).not.toHaveBeenCalled();
	// finish the drag
	window.dispatchEvent(new DragEvent('dragend', { cancelable: true, bubbles: true }));

	// monitor still told about the drop
	expect(ordered).toEqual(['monitor:drop']);

	// all drag event listeners removed
	expect(removeWindowEventListener).toHaveBeenCalledTimes(postLiftAddEventListenerCount);

	unbindMonitor();
});
