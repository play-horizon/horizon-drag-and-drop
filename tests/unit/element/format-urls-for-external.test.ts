/**
 * Unit tests of elements: format urls for external.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, it } from 'vitest';
import { draggable } from '../../../src/element/adapter.ts';
import { combine } from '../../../src/combine.ts';
import { formatURLsForExternal } from '../../../src/element/format-urls-for-external.ts';
import { appendToBody, getElements, reset } from '../harness.ts';

afterEach(reset);

it('should allow the ability to add multiple urls to a drag', () => {
	const [A] = getElements('div');
	const ordered: string[] = [];

	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(A),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: A,
			onGenerateDragPreview: () => ordered.push('preview'),
			getInitialDataForExternal: () => ({
				'text/uri-list': formatURLsForExternal(['https://example.com/', 'https://domevents.dev/'])
			})
		})
	);

	const event = new DragEvent('dragstart', { bubbles: true });

	// @ts-expect-error - TS18048 - Value may be undefined.
	A.dispatchEvent(event);

	expect(ordered).toEqual(['preview']);
	expect(event.dataTransfer?.types.includes('text/uri-list')).toBe(true);
	expect(event.dataTransfer?.getData('text/uri-list')).toBe(
		'https://example.com/\r\nhttps://domevents.dev/'
	);

	cleanup();
});
