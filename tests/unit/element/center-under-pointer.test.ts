/**
 * Unit tests of elements: center under pointer.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, it, vi } from 'vitest';
import { nextAnimationFrame } from '../animation-frames.ts';
import { fireEvent } from '@testing-library/dom';
import assert from 'node:assert/strict';

import { draggable, type ElementEventPayloadMap } from '../../../src/element/adapter.ts';
import { combine } from '../../../src/combine.ts';
import { centerUnderPointer } from '../../../src/element/drag-preview/center-under-pointer.ts';
import { setCustomNativeDragPreview } from '../../../src/element/drag-preview/set-custom-native-drag-preview.ts';
import { appendToBody, getElements, getRect, reset, setBoundingClientRect } from '../harness.ts';

/**
 * Note: I have tested what I can about custom native drag previews in this file.
 * Ideally we would have VR tests that ensured the custom native drag preview
 * behaved how we expected in lots of scenarios. However, our VR testing today
 * does not capture native drag previews as drag previews are rendered outside of
 * the browser window on a separate native layer.
 */

afterEach(reset);

it('should position the center of the drag preview user the users pointer', async () => {
	const [A] = getElements('div');
	const ordered: string[] = [];
	let pointerToContainer: HTMLElement | null = null;
	const rect: DOMRect = getRect({ top: 0, bottom: 100, left: 0, right: 20 });
	const setImageMock = vi.fn();
	function makeMock(
		nativeSetDragImage: ElementEventPayloadMap['onGenerateDragPreview']['nativeSetDragImage']
	) {
		assert(nativeSetDragImage);
		return (...args: Parameters<typeof nativeSetDragImage>) => {
			setImageMock(...args);
			nativeSetDragImage(...args);
		};
	}
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(A),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: A,
			onGenerateDragPreview({ nativeSetDragImage }) {
				ordered.push('preview');
				setCustomNativeDragPreview({
					getOffset: centerUnderPointer,
					render({ container }) {
						pointerToContainer = container;
						setBoundingClientRect(container, rect);
						const preview = document.createElement('div');
						container.appendChild(preview);
					},
					nativeSetDragImage: makeMock(nativeSetDragImage)
				});
			},
			onDragStart: () => ordered.push('start')
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragStart(A);

	expect(ordered).toEqual(['preview']);
	ordered.length = 0;
	// setDragImage not called until the next microtask for framework compatibility
	await Promise.resolve();
	expect(setImageMock).toHaveBeenNthCalledWith(
		1,
		pointerToContainer,
		rect.width / 2,
		rect.height / 2
	);

	nextAnimationFrame();
	expect(ordered).toEqual(['start']);

	cleanup();
});
