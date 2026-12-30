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
	paragraph.textContent = 'Hello world';
	const ordered: string[] = [];

	const cleanup = combine(
		appendToBody(A),
		appendToBody(paragraph),
		monitorForExternal({
			onDragStart: () => ordered.push('a(external):start')
		})
	);

	nativeDrag.startTextSelectionDrag({
		element: paragraph
	});

	expect(ordered).toEqual([]);

	cleanup();
});
