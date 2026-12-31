/**
 * Unit tests of Android: not android.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, it } from 'vitest';
import { fireEvent } from '@testing-library/dom';
import { bind } from 'bind-event-listener';
import assert from 'node:assert/strict';

import { dropTargetForExternal } from '../../../src/external/drop-target-for-external.ts';
import { draggable } from '../../../src/element/adapter.ts';
import { monitorForExternal } from '../../../src/external/monitor-for-external.ts';
import { combine } from '../../../src/combine.ts';
import { getHTML } from '../../../src/external/get-html.ts';
import { androidFallbackText } from '../../../src/browser/android.ts';
import { textMediaType } from '../../../src/media-types/text-media-type.ts';
import { appendToBody, getElements, nativeDrag, reset, userEvent } from '../harness.ts';

// In a file of its own: the library reads the browser's name once, and `is-android.test.ts`
// changes it.

afterEach(reset);

it('should not add a fake "text/plain" entry', () => {
	const [element] = getElements('div');
	const ordered: string[] = [];
	let transfer: DataTransfer = new DataTransfer();

	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(element),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element,
			onGenerateDragPreview: () => ordered.push('draggable:preview'),
			onDragStart: () => ordered.push('draggable:start')
		}),
		bind(window, {
			type: 'dragstart',
			listener(event) {
				assert(event.dataTransfer);
				ordered.push('native:start');
				transfer = event.dataTransfer;
			},
			// want to come in after the element adapter
			options: { capture: false }
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.lift(element);

	expect(ordered).toEqual(['draggable:preview', 'native:start', 'draggable:start']);
	assert(transfer);

	expect(transfer.types).toEqual(['application/vnd.horizon-drag-and-drop']);
	expect(transfer.getData('text/plain')).toEqual('');

	cleanup();
});

it('should not expose a "text/plain" type (or item) to the external adapter if the data is the fake android data', () => {
	const [A] = getElements('div');
	const ordered: string[] = [];

	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(A),
		dropTargetForExternal({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: A,
			onDragEnter: () => ordered.push('A:enter'),
			onDrop: () => ordered.push('A:drop')
		}),
		monitorForExternal({
			onDragStart: ({ source }) => {
				ordered.push('monitor:start');
				// Android fallback is removed, and we only get html
				expect(source.types).toEqual(['text/html']);

				// items not exposed until drop
				expect(source.items).toEqual([]);
			},
			onDrop({ source }) {
				ordered.push('monitor:drop');

				// Android fallback is removed, and we only get html
				expect(source.types).toEqual(['text/html']);
				// item not exposed
				expect(source.items.length).toBe(1);
				// data not exposed
				expect(source.getStringData('text/plain')).toBe(null);

				expect(getHTML({ source: source })).toBe('<strong>Hello</strong>');
			}
		})
	);

	nativeDrag.startExternal({
		items: [
			{ type: textMediaType, data: androidFallbackText },
			{ type: 'text/html', data: '<strong>Hello</strong>' }
		]
	});

	expect(ordered).toEqual(['monitor:start']);
	ordered.length = 0;

	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragEnter(A);
	expect(ordered).toEqual(['A:enter']);
	ordered.length = 0;

	nativeDrag.drop({
		items: [
			{ type: textMediaType, data: androidFallbackText },
			{ type: 'text/html', data: '<strong>Hello</strong>' }
		],
		target: A
	});

	expect(ordered).toEqual(['A:drop', 'monitor:drop']);

	cleanup();
});
