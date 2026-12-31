/**
 * Unit tests: test environment guardrail.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, beforeEach, expect, it, vi, type MockInstance } from 'vitest';
import { draggable } from '../../src/element/adapter.ts';
import { monitorForExternal } from '../../src/external/monitor-for-external.ts';
import { monitorForTextSelection } from '../../src/text-selection/monitor-for-text-selection.ts';
import { combine } from '../../src/combine.ts';
import { appendToBody, getElements, nativeDrag, reset, userEvent } from './harness.ts';

let warn: MockInstance;

beforeEach(() => {
	warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
	reset();
});

afterEach(() => {
	warn.mockRestore();
});

it('should warn if a drag event is not setup correctly [element adapter]', () => {
	const [A] = getElements('div');
	const ordered: string[] = [];
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(A),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: A,
			onGenerateDragPreview() {
				ordered.push('element:preview');
			},
			onDragStart() {
				ordered.push('element:start');
			}
		})
	);
	expect(warn).not.toHaveBeenCalled();

	// Not using the DragEvent constructor
	// @ts-expect-error - TS18048 - Value may be undefined.
	A.dispatchEvent(new Event('dragstart', { cancelable: true, bubbles: true }));

	expect(warn).toHaveBeenCalled();
	// drag did not start
	expect(ordered).toEqual([]);

	// validating setup
	warn.mockClear();

	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.lift(A);
	expect(ordered).toEqual(['element:preview', 'element:start']);
	expect(warn).not.toHaveBeenCalled();

	cleanup();
});

it('should warn if a drag event is not setup correctly [external adapter]', () => {
	const ordered: string[] = [];
	const cleanup = combine(
		monitorForExternal({
			onDragStart() {
				ordered.push('external:start');
			}
		})
	);
	expect(warn).not.toHaveBeenCalled();

	// Not using the DragEvent constructor
	document.body.dispatchEvent(new Event('dragenter', { cancelable: true, bubbles: true }));

	expect(warn).toHaveBeenCalled();
	// drag did not start
	expect(ordered).toEqual([]);

	// validating setup
	warn.mockClear();

	nativeDrag.startExternal({
		items: [{ type: 'text/html', data: 'hello there' }]
	});

	expect(ordered).toEqual(['external:start']);
	expect(warn).not.toHaveBeenCalled();

	cleanup();
});

it('should warn if a drag event is not setup correctly [text selection adapter]', () => {
	const [paragraph] = getElements('p');
	// @ts-expect-error - TS18048 - Value may be undefined.
	paragraph.textContent = 'Hello';
	const ordered: string[] = [];
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(paragraph),
		monitorForTextSelection({
			onDragStart() {
				ordered.push('text-selection:start');
			}
		})
	);
	expect(warn).not.toHaveBeenCalled();

	// Not using the DragEvent constructor
	// @ts-expect-error - TS18048 - Value may be undefined.
	paragraph.dispatchEvent(new Event('dragstart', { cancelable: true, bubbles: true }));

	expect(warn).toHaveBeenCalled();
	// drag did not start
	expect(ordered).toEqual([]);

	// validating setup
	warn.mockClear();

	// @ts-expect-error - TS2322 - Value may be undefined.
	nativeDrag.startTextSelectionDrag({ element: paragraph });

	expect(ordered).toEqual(['text-selection:start']);
	expect(warn).not.toHaveBeenCalled();

	cleanup();
});
