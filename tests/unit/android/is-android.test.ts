/**
 * Unit tests of Android: is android.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterAll, afterEach, expect, it } from 'vitest';
import { fireEvent } from '@testing-library/dom';
import { bind } from 'bind-event-listener';
import assert from 'node:assert/strict';

import { dropTargetForExternal } from '../../../src/external/drop-target-for-external.ts';
import { draggable } from '../../../src/element/adapter.ts';
import { elementAdapterNativeDataKey } from '../../../src/element/native-data-key.ts';
import { monitorForExternal } from '../../../src/external/monitor-for-external.ts';
import type { CleanupFn } from '../../../src/types.ts';
import { combine } from '../../../src/combine.ts';
import { getHTML } from '../../../src/external/get-html.ts';
import { androidFallbackText } from '../../../src/browser/android.ts';
import { textMediaType } from '../../../src/media-types/text-media-type.ts';
import { appendToBody, getElements, nativeDrag, reset, userEvent } from '../harness.ts';

function setAndroidUserAgent(): CleanupFn {
	const original = navigator.userAgent;

	Object.defineProperty(navigator, 'userAgent', {
		value:
			'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.6099.43 Mobile Safari/537.36',
		writable: true
	});

	return function cleanup() {
		Object.defineProperty(navigator, 'userAgent', {
			value: original,
			writable: true
		});
	};
}

const resetUserAgent = setAndroidUserAgent();
afterAll(resetUserAgent);
afterEach(reset);

it('should add fallback "text/plain" data if none is already added by an draggable', () => {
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
			// want to come in after the external adapter
			options: { capture: false }
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.lift(element);

	expect(ordered).toEqual(['draggable:preview', 'native:start', 'draggable:start']);
	assert(transfer);

	expect(transfer.types).toEqual([elementAdapterNativeDataKey, 'text/plain']);
	expect(transfer.getData('text/plain')).toEqual(androidFallbackText);

	cleanup();
});

it('should not add fallback "text/plain" data if "text/plain" is already added by an draggable', () => {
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
			onDragStart: () => ordered.push('draggable:start'),
			getInitialDataForExternal: () => ({ 'text/plain': 'Hello' })
		}),
		bind(window, {
			type: 'dragstart',
			listener(event) {
				assert(event.dataTransfer);
				ordered.push('native:start');
				transfer = event.dataTransfer;
			},
			// want to come in after the external adapter
			options: { capture: false }
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.lift(element);

	expect(ordered).toEqual(['draggable:preview', 'native:start', 'draggable:start']);
	assert(transfer);

	expect(transfer.types).toEqual([elementAdapterNativeDataKey, 'text/plain']);
	expect(transfer.getData('text/plain')).toEqual('Hello');

	cleanup();
});

it('should not add fallback "text/plain" data if "text/uri-list" is already added by an draggable', () => {
	const [element] = getElements('div');
	const ordered: string[] = [];
	let nativeDataTransfer: DataTransfer = new DataTransfer();

	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(element),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element,
			onGenerateDragPreview: () => ordered.push('draggable:preview'),
			onDragStart: () => ordered.push('draggable:start'),
			getInitialDataForExternal: () => ({
				'text/uri-list': 'https://example.com'
			})
		}),
		bind(window, {
			type: 'dragstart',
			listener(event) {
				assert(event.dataTransfer);
				ordered.push('native:start');
				nativeDataTransfer = event.dataTransfer;
			},
			// want to come in after the external adapter
			options: { capture: false }
		})
	);

	// firing "dragstart", but not doing a full lift
	// (which comes after an animation frame)
	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragStart(element);

	expect(ordered).toEqual(['draggable:preview', 'native:start']);
	assert(nativeDataTransfer);

	expect(nativeDataTransfer.types).toEqual([
		elementAdapterNativeDataKey,
		'text/uri-list'
		// text/plain not included
	]);
	// the native data transfer returns "" when no data is set,
	// or if the empty string is explicitly set.
	expect(nativeDataTransfer.getData('text/plain')).toBe('');

	cleanup();
});

it('should not start a external drag if the only data is the android fallback "text/plain" data', () => {
	const [element] = getElements('div');
	const ordered: string[] = [];

	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(element),
		monitorForExternal({
			onDragStart: () => ordered.push('monitor:start')
		})
	);

	nativeDrag.startExternal({
		items: [
			{ type: elementAdapterNativeDataKey, data: '' },
			{ type: textMediaType, data: androidFallbackText }
		]
	});

	// drag not started
	expect(ordered).toEqual([]);

	cleanup();
});

it('should not expose a "text/plain" type (or item) to the external adapter if the data is the fake android data', () => {
	const ordered: string[] = [];
	const [A] = getElements('div');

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

				expect(source.items.length).toBe(1);
				expect(getHTML({ source })).toBe('<strong>Hello</strong>');
				expect(source.getStringData('text/plain')).toBe(null);
			}
		})
	);

	nativeDrag.startExternal({
		items: [
			{ type: textMediaType, data: androidFallbackText },
			{ type: 'text/html', data: '<strong>Hello</strong>' }
		]
	});

	// drag not started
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
		]
	});

	expect(ordered).toEqual(['A:drop', 'monitor:drop']);

	cleanup();
});
