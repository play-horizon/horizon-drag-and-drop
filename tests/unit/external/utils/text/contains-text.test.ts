/**
 * Unit tests of drags from outside the page: contains text.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, test } from 'vitest';
import assert from 'node:assert/strict';

import { dropTargetForExternal } from '../../../../../src/external/drop-target-for-external.ts';
import type { ExternalEventBasePayload } from '../../../../../src/external/events.ts';
import { monitorForExternal } from '../../../../../src/external/monitor-for-external.ts';
import { combine } from '../../../../../src/combine.ts';
import { containsText } from '../../../../../src/external/contains-text.ts';
import { appendToBody, getBubbleOrderedTree, nativeDrag, reset } from '../../../harness.ts';

afterEach(reset);

test('when dragging no text, containsText() should return false', () => {
	const [A] = getBubbleOrderedTree();
	const ordered: string[] = [];
	const payloads: ExternalEventBasePayload[] = [];
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(A),
		dropTargetForExternal({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: A
		}),
		monitorForExternal({
			onDragStart: (args) => {
				ordered.push('start');
				payloads.push(args);
			},
			onDrop: (args) => {
				ordered.push('drop');
				payloads.push(args);
			}
		})
	);

	nativeDrag.startExternal({ items: [{ data: 'Hello', type: 'text/html' }] });

	expect(ordered).toEqual(['start']);
	expect(payloads.length).toBe(1);
	const first = payloads[0];
	assert(first);
	expect(containsText(first)).toBe(false);
	ordered.length = 0;
	payloads.length = 0;

	// Okay, now let's drop
	nativeDrag.drop({ items: [{ data: 'Hello', type: 'text/html' }] });

	expect(ordered).toEqual(['drop']);
	expect(payloads.length).toBe(1);
	const second = payloads[0];
	assert(second);
	expect(containsText(second)).toBe(false);

	cleanup();
});

test('when dragging text, containsText() should return true', () => {
	const [A] = getBubbleOrderedTree();
	const ordered: string[] = [];
	const payloads: ExternalEventBasePayload[] = [];
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(A),
		dropTargetForExternal({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: A
		}),
		monitorForExternal({
			onDragStart: (args) => {
				ordered.push('start');
				payloads.push(args);
			},
			onDrop: (args) => {
				ordered.push('drop');
				payloads.push(args);
			}
		})
	);

	const items = [{ data: 'Hi', type: 'text/plain' }];
	nativeDrag.startExternal({ items });

	expect(ordered).toEqual(['start']);
	expect(payloads.length).toBe(1);
	const first = payloads[0];
	assert(first);
	expect(containsText(first)).toBe(true);
	ordered.length = 0;
	payloads.length = 0;

	// Okay, now let's drop
	nativeDrag.drop({ items });

	expect(ordered).toEqual(['drop']);
	expect(payloads.length).toBe(1);
	const second = payloads[0];
	assert(second);
	expect(containsText(second)).toBe(true);

	cleanup();
});

test('when dragging multiple types of native data (including text), containsText() should return true', () => {
	const [A] = getBubbleOrderedTree();
	const ordered: string[] = [];
	const payloads: ExternalEventBasePayload[] = [];
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(A),
		dropTargetForExternal({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: A
		}),
		monitorForExternal({
			onDragStart: (args) => {
				ordered.push('start');
				payloads.push(args);
			},
			onDrop: (args) => {
				ordered.push('drop');
				payloads.push(args);
			}
		})
	);

	const items = [
		{ data: '<h1>Alex was here<h1>', type: 'text/html' },
		{ data: 'Hello', type: 'text/plain' }
	];
	nativeDrag.startExternal({
		items
	});

	expect(ordered).toEqual(['start']);
	expect(payloads.length).toBe(1);
	const first = payloads[0];
	assert(first);
	expect(containsText(first)).toBe(true);
	ordered.length = 0;
	payloads.length = 0;

	// Okay, now lets drop

	nativeDrag.drop({ items });

	expect(ordered).toEqual(['drop']);
	expect(payloads.length).toBe(1);
	const second = payloads[0];
	assert(second);
	expect(containsText(second)).toBe(true);

	cleanup();
});
