/**
 * Unit tests of drags from outside the page: some.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, it } from 'vitest';
import { fireEvent } from '@testing-library/dom';
import assert from 'node:assert/strict';

import { dropTargetForExternal } from '../../../../src/external/drop-target-for-external.ts';
import type { ExternalEventBasePayload } from '../../../../src/external/events.ts';
import { monitorForExternal } from '../../../../src/external/monitor-for-external.ts';
import { combine } from '../../../../src/combine.ts';
import { containsHTML } from '../../../../src/external/contains-html.ts';
import { containsText } from '../../../../src/external/contains-text.ts';
import { getHTML } from '../../../../src/external/get-html.ts';
import { getText } from '../../../../src/external/get-text.ts';
import { getURLs } from '../../../../src/external/get-urls.ts';
import { some } from '../../../../src/external/some.ts';
import { appendToBody, getBubbleOrderedTree, nativeDrag, reset } from '../../harness.ts';

afterEach(reset);

it('should pass when all drag types that match', () => {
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
			canMonitor: some(containsText, containsHTML),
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
		{ data: '<h1>Hello world</h1>', type: 'text/html' },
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

	expect(getHTML({ source: second.source })).toEqual('<h1>Hello world</h1>');
	expect(getText({ source: second.source })).toBe('Hello');

	cleanup();
});

it('should pass when any drag type matches', () => {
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
			canMonitor: some(containsText, containsHTML),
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

	const items = [{ data: '<h1>Hello world</h1>', type: 'text/html' }];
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

	expect(getHTML({ source: second.source })).toEqual('<h1>Hello world</h1>');
	expect(containsText({ source: second.source })).toBe(false);

	cleanup();
});

it('should not pass when no drag type matches', () => {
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
			canMonitor: some(containsText, containsHTML),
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

	// monitor not called
	expect(ordered).toEqual([]);

	cleanup();
});
