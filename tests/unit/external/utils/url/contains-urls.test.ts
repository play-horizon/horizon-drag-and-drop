/**
 * Unit tests of drags from outside the page: contains urls.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, test } from 'vitest';
import { fireEvent } from '@testing-library/dom';
import assert from 'node:assert/strict';

import { dropTargetForExternal } from '../../../../../src/external/drop-target-for-external.ts';
import type { ExternalEventBasePayload } from '../../../../../src/external/events.ts';
import { monitorForExternal } from '../../../../../src/external/monitor-for-external.ts';
import { combine } from '../../../../../src/combine.ts';
import { containsText } from '../../../../../src/external/contains-text.ts';
import { containsURLs } from '../../../../../src/external/contains-urls.ts';
import { getText } from '../../../../../src/external/get-text.ts';
import { getURLs } from '../../../../../src/external/get-urls.ts';
import { appendToBody, getBubbleOrderedTree, nativeDrag, reset } from '../../../harness.ts';

afterEach(reset);

test('when dragging no urls, containsURLs() should return false', () => {
	const [A] = getBubbleOrderedTree();
	const ordered: string[] = [];
	const payloads: ExternalEventBasePayload[] = [];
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
			onDragStart: (args) => {
				ordered.push('monitor:start');
				payloads.push(args);
			},
			onDrop: (args) => {
				ordered.push('monitor:drop');
				payloads.push(args);
			}
		})
	);

	const items = [{ data: 'Hello', type: 'text/plain' }];
	nativeDrag.startExternal({
		items
	});

	// when starting a drag, no items are exposed
	expect(ordered).toEqual(['monitor:start']);
	expect(payloads.length).toBe(1);
	const first = payloads[0];
	assert(first);
	expect(containsURLs({ source: first.source })).toEqual(false);
	ordered.length = 0;
	payloads.length = 0;

	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragEnter(A);

	expect(ordered).toEqual(['A:enter']);
	ordered.length = 0;

	nativeDrag.drop({
		items
	});

	expect(ordered).toEqual(['A:drop', 'monitor:drop']);
	expect(payloads.length).toBe(1);
	const second = payloads[0];
	assert(second);
	expect(containsURLs({ source: second.source })).toEqual(false);

	// checking the text is there
	expect(getText({ source: second.source })).toEqual('Hello');

	cleanup();
});

test('when dragging urls, containsURLs() should return true', () => {
	const [A] = getBubbleOrderedTree();
	const ordered: string[] = [];
	const payloads: ExternalEventBasePayload[] = [];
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
			onDragStart: (args) => {
				ordered.push('monitor:start');
				payloads.push(args);
			},
			onDrop: (args) => {
				ordered.push('monitor:drop');
				payloads.push(args);
			}
		})
	);

	const items = [{ data: 'https://example.com/', type: 'text/uri-list' }];
	nativeDrag.startExternal({
		items
	});

	// when starting a drag, no items are exposed
	expect(ordered).toEqual(['monitor:start']);
	expect(payloads.length).toBe(1);
	const first = payloads[0];
	assert(first);
	expect(containsURLs({ source: first.source })).toEqual(true);
	ordered.length = 0;
	payloads.length = 0;

	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragEnter(A);

	expect(ordered).toEqual(['A:enter']);
	ordered.length = 0;

	nativeDrag.drop({
		items
	});

	expect(ordered).toEqual(['A:drop', 'monitor:drop']);
	expect(payloads.length).toBe(1);
	const second = payloads[0];
	assert(second);
	expect(containsURLs({ source: second.source })).toEqual(true);

	// checking the text is there
	expect(getURLs({ source: second.source })).toEqual(['https://example.com/']);

	cleanup();
});

test('when dragging multiple types of native data (including urls), containsURLs() should return true', () => {
	const [A] = getBubbleOrderedTree();
	const ordered: string[] = [];
	const payloads: ExternalEventBasePayload[] = [];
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
			onDragStart: (args) => {
				ordered.push('monitor:start');
				payloads.push(args);
			},
			onDrop: (args) => {
				ordered.push('monitor:drop');
				payloads.push(args);
			}
		})
	);

	const items = [
		{ data: 'https://example.com/', type: 'text/uri-list' },
		{ data: 'Hello', type: 'text/plain' }
	];
	nativeDrag.startExternal({
		items
	});

	// when starting a drag, no items are exposed
	expect(ordered).toEqual(['monitor:start']);
	expect(payloads.length).toBe(1);
	const first = payloads[0];
	assert(first);
	expect(containsURLs({ source: first.source })).toEqual(true);
	ordered.length = 0;
	payloads.length = 0;

	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragEnter(A);

	expect(ordered).toEqual(['A:enter']);
	ordered.length = 0;

	nativeDrag.drop({
		items
	});

	expect(ordered).toEqual(['A:drop', 'monitor:drop']);
	expect(payloads.length).toBe(1);
	const second = payloads[0];
	assert(second);
	expect(containsURLs({ source: second.source })).toEqual(true);

	// checking url is there
	expect(getURLs({ source: second.source })).toEqual(['https://example.com/']);
	// checking our text is there
	expect(containsText({ source: second.source })).toEqual(true);

	cleanup();
});
