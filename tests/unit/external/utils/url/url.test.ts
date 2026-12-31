/**
 * Unit tests of drags from outside the page: url.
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
import { getText } from '../../../../../src/external/get-text.ts';
import { getURLs } from '../../../../../src/external/get-urls.ts';
import { appendToBody, getBubbleOrderedTree, nativeDrag, reset } from '../../../harness.ts';

afterEach(reset);

test('when dragging no urls, getURLs() should return []', () => {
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

	const items = [{ data: '<h1>Declan is a boss</h1>', type: 'text/html' }];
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
	expect(getURLs({ source: second.source })).toEqual([]);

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
		description: 'multiple urls',
		uriValue: 'https://example.com/\r\nhttps://www.example.org/',
		expectedGetURLValue: ['https://example.com/', 'https://www.example.org/']
	},
	{
		description: 'single comment',
		uriValue: '# just a comment',
		expectedGetURLValue: []
	},
	{
		description: 'comments and urls',
		uriValue: '#first\r\nhttps://example.com/\r\n#second\r\nhttps://www.example.org/\r\n#third',
		expectedGetURLValue: ['https://example.com/', 'https://www.example.org/']
	},
	{
		description: 'urls with path segments (checking "#" in a url is okay)',
		uriValue: 'https://example.com/components/avatar/examples#circle',
		expectedGetURLValue: ['https://example.com/components/avatar/examples#circle']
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

		const items = [{ data: scenario.uriValue, type: 'text/uri-list' }];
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
		expect(second.source.getStringData('text/uri-list')).toEqual(scenario.uriValue);
		// validating our helper works how I expect
		expect(getURLs({ source: second.source })).toEqual(scenario.expectedGetURLValue);

		cleanup();
	});
});

test('when dragging multiple types of native data (including urls), getURLs() should only return the urls', () => {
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
	expect(getURLs({ source: second.source })).toEqual(['https://example.com/']);

	// checking the text is there too
	expect(getText({ source: second.source })).toEqual('Hello');

	cleanup();
});
