/**
 * Unit tests of drags from outside the page: firefox fix.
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
import { containsURLs } from '../../../../../src/external/contains-urls.ts';
import { getURLs } from '../../../../../src/external/get-urls.ts';
import { appendToBody, getBubbleOrderedTree, nativeDrag, reset } from '../../../harness.ts';

/**
 * 🦊🐞
 * When dragging a URL from the Firefox address bar or bookmarks
 * they are currently not adding an entry for "text/uri-list".
 * They add "text/x-moz-url" data which contains the same information
 * in a different format.
 *
 * [Bug report](https://bugzilla.mozilla.org/show_bug.cgi?id=1912164)
 */

afterEach(reset);

test('getURL() should use "text/uri-list" before "text/x-moz-url"', () => {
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
		{ data: 'https://example.com', type: 'text/x-moz-url' },
		{ data: 'https://example.org', type: 'text/uri-list' }
	];
	nativeDrag.startExternal({
		items
	});

	// when starting a drag, no items are exposed
	expect(ordered).toEqual(['monitor:start']);
	expect(payloads.length).toBe(1);
	const first = payloads[0];
	assert(first);
	expect(getURLs({ source: first.source })).toEqual([]);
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
	// validating the raw data is what we set
	expect(second.source.getStringData('text/uri-list')).toEqual('https://example.org');
	expect(second.source.getStringData('text/x-moz-url')).toEqual('https://example.com');

	// only returning text/uri-list data
	expect(getURLs({ source: second.source })).toEqual(['https://example.org']);

	cleanup();
});

type Scenario = {
	description: string;
	uriValue: string;
	expectedGetURLValue: string[];
};
const scenarios: Scenario[] = [
	{
		description: 'single url',
		uriValue: 'https://example.com/',
		expectedGetURLValue: ['https://example.com/']
	},
	{
		description: 'url with title',
		uriValue: 'https://example.com/\nExample',
		expectedGetURLValue: ['https://example.com/']
	},
	{
		description: 'multiple url with titles',
		uriValue: 'https://example.com/\nExample\nhttps://domevents.dev/\nDOM Events',
		expectedGetURLValue: ['https://example.com/', 'https://domevents.dev/']
	},
	{
		// not sure if this is possible, but just being safe
		description: 'url with title + url with no title',
		uriValue: 'https://example.com/\nExample\nhttps://domevents.dev/',
		expectedGetURLValue: ['https://example.com/', 'https://domevents.dev/']
	}
];

scenarios.forEach((scenario) => {
	test(`getURL() case: ${scenario.description}`, () => {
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

		const items = [{ data: scenario.uriValue, type: 'text/x-moz-url' }];
		nativeDrag.startExternal({
			items
		});

		// when starting a drag, no items are exposed
		expect(ordered).toEqual(['monitor:start']);
		expect(payloads.length).toBe(1);
		const first = payloads[0];
		assert(first);
		expect(getURLs({ source: first.source })).toEqual([]);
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
		// validating the raw data is what we set
		expect(second.source.getStringData('text/x-moz-url')).toEqual(scenario.uriValue);
		// validating our helper works how I expect
		expect(getURLs({ source: second.source })).toEqual(scenario.expectedGetURLValue);

		cleanup();
	});
});

test('containsURLs() should return true if "text/x-moz-url" data is being dragged', () => {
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

	const items = [{ data: 'https://example.com/', type: 'text/x-moz-url' }];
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

	cleanup();
});
