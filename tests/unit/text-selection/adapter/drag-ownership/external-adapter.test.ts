/**
 * Unit tests of dragged text selections: external adapter.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, test } from 'vitest';
import { monitorForExternal } from '../../../../../src/external/monitor-for-external.ts';
import { combine } from '../../../../../src/combine.ts';
import { appendToBody, getElements, nativeDrag, reset } from '../../../harness.ts';

afterEach(reset);

test('text selection drags should not trigger the external adapter', () => {
	const [A] = getElements('div');
	const [paragraph] = getElements('div');
	// @ts-expect-error - TS18048 - Value may be undefined.
	paragraph.textContent = 'Hello world';
	const ordered: string[] = [];

	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(A),
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(paragraph),
		monitorForExternal({
			onDragStart: () => ordered.push('a(external):start')
		})
	);

	nativeDrag.startTextSelectionDrag({
		// @ts-expect-error - TS2322 - Value may be undefined.
		element: paragraph
	});

	expect(ordered).toEqual([]);

	cleanup();
});
