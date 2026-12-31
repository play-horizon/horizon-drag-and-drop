/**
 * Unit tests of drags from outside the page: get string data.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, test } from 'vitest';
import { fireEvent } from '@testing-library/dom';
import assert from 'node:assert/strict';

import { dropTargetForExternal } from '../../../../src/external/drop-target-for-external.ts';
import { elementAdapterNativeDataKey } from '../../../../src/element/native-data-key.ts';
import type { ExternalEventBasePayload } from '../../../../src/external/events.ts';
import { monitorForExternal } from '../../../../src/external/monitor-for-external.ts';
import { combine } from '../../../../src/combine.ts';
import { appendToBody, getBubbleOrderedTree, nativeDrag, reset } from '../../harness.ts';

afterEach(reset);

// Using this little wrapper as TypeScript was
// incorrectly inferring that a local `drop` variable
// was never being set (even though it was being set in onDrop)
function getBucket() {
	let drop: ExternalEventBasePayload | null = null;

	return {
		setDrop(value: ExternalEventBasePayload) {
			drop = value;
		},
		getDrop(): ExternalEventBasePayload {
			assert(drop, 'drop was not set');
			return drop;
		}
	};
}

test('getData() should return null when nothing of that type is dragging', () => {
	const [A] = getBubbleOrderedTree();
	const ordered: string[] = [];
	const bucket = getBucket();

	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(A),
		dropTargetForExternal({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: A,
			onDragEnter: () => {
				ordered.push('A:enter');
			},
			onDrop: (args) => {
				ordered.push('A:drop');
				bucket.setDrop(args);
			}
		}),
		monitorForExternal({
			onDragStart: () => {
				ordered.push('monitor:start');
			},
			onDropTargetChange: () => {
				ordered.push('monitor:change');
			},
			onDrop: () => {
				ordered.push('monitor:drop');
			}
		})
	);

	nativeDrag.startExternal({ items: [{ type: 'text/plain', data: 'hello' }] });

	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragEnter(A);
	nativeDrag.drop({
		target: A,
		items: [{ type: 'text/plain', data: 'hello' }]
	});
	expect(ordered).toEqual(['monitor:start', 'A:enter', 'monitor:change', 'A:drop', 'monitor:drop']);

	expect(bucket.getDrop().source.getStringData('text/html')).toBe(null);
	// validation
	expect(bucket.getDrop().source.getStringData('text/plain')).toBe('hello');

	cleanup();
});

test('getData() should return "" if "" is explicitly set', () => {
	const [A] = getBubbleOrderedTree();
	const ordered: string[] = [];
	const bucket = getBucket();

	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(A),
		dropTargetForExternal({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: A,
			onDragEnter: () => {
				ordered.push('A:enter');
			},
			onDrop: (args) => {
				ordered.push('A:drop');
				bucket.setDrop(args);
			}
		}),
		monitorForExternal({
			onDragStart: () => {
				ordered.push('monitor:start');
			},
			onDropTargetChange: () => {
				ordered.push('monitor:change');
			},
			onDrop: () => {
				ordered.push('monitor:drop');
			}
		})
	);

	nativeDrag.startExternal({ items: [{ type: 'text/plain', data: '' }] });

	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragEnter(A);
	nativeDrag.drop({
		target: A,
		items: [{ type: 'text/plain', data: '' }]
	});
	expect(ordered).toEqual(['monitor:start', 'A:enter', 'monitor:change', 'A:drop', 'monitor:drop']);

	expect(bucket.getDrop().source.getStringData('text/plain')).toBe('');

	cleanup();
});

test('getData() should return null if requesting the element adapter private key', () => {
	const [A] = getBubbleOrderedTree();
	const ordered: string[] = [];
	const bucket = getBucket();

	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(A),
		dropTargetForExternal({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: A,
			onDragEnter: () => {
				ordered.push('A:enter');
			},
			onDrop: (args) => {
				ordered.push('A:drop');
				bucket.setDrop(args);
			}
		}),
		monitorForExternal({
			onDragStart: () => {
				ordered.push('monitor:start');
			},
			onDropTargetChange: () => {
				ordered.push('monitor:change');
			},
			onDrop: () => {
				ordered.push('monitor:drop');
			}
		})
	);

	nativeDrag.startExternal({ items: [{ type: 'text/plain', data: '' }] });

	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragEnter(A);
	nativeDrag.drop({
		target: A,
		items: [{ type: 'text/plain', data: '' }]
	});
	expect(ordered).toEqual(['monitor:start', 'A:enter', 'monitor:change', 'A:drop', 'monitor:drop']);

	expect(bucket.getDrop().source.getStringData(elementAdapterNativeDataKey)).toBe(null);

	cleanup();
});
