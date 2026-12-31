/**
 * Unit tests of elements: pointer outside of preview.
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
import { pointerOutsideOfPreview } from '../../../src/element/drag-preview/pointer-outside-of-preview.ts';
import { setCustomNativeDragPreview } from '../../../src/element/drag-preview/set-custom-native-drag-preview.ts';
import { appendToBody, getElements, getRect, reset, setBoundingClientRect } from '../harness.ts';

afterEach(reset);

it('should position shift the drag preview off the users pointer (ltr)', async () => {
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
					getOffset: pointerOutsideOfPreview({
						x: '10px',
						y: '20px'
					}),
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
	// position drag preview at default of top / left at 0 on the users pointer
	assert(pointerToContainer);
	// setDragImage not called until the next microtask for framework compatibility
	await Promise.resolve();
	// position drag preview relative to the top left corner
	expect(setImageMock).toHaveBeenNthCalledWith(1, pointerToContainer, 0, 0);
	// use a transparent border to shift the drag preview
	expect((pointerToContainer as HTMLElement).style.borderInlineStart).toEqual(
		'10px solid transparent'
	);
	expect((pointerToContainer as HTMLElement).style.borderTop).toEqual('20px solid transparent');

	nextAnimationFrame();
	expect(ordered).toEqual(['start']);

	cleanup();
});

it('should position shift the drag preview off the users pointer (rtl)', async () => {
	// jsdom doesn't compute `direction`
	const getComputedStyle = vi
		.spyOn(window, 'getComputedStyle')
		.mockReturnValue({ direction: 'rtl' } as CSSStyleDeclaration);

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
					getOffset: pointerOutsideOfPreview({
						x: '10px',
						y: '20px'
					}),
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
	// position drag preview at default of top / left at 0 on the users pointer
	assert(pointerToContainer);
	// setDragImage not called until the next microtask for framework compatibility
	await Promise.resolve();
	// position drag preview relative to the top right corner
	expect(setImageMock).toHaveBeenNthCalledWith(1, pointerToContainer, rect.width, 0);
	// use a transparent border to shift the drag preview
	expect((pointerToContainer as HTMLElement).style.borderInlineStart).toEqual(
		'10px solid transparent'
	);
	expect((pointerToContainer as HTMLElement).style.borderTop).toEqual('20px solid transparent');

	nextAnimationFrame();
	expect(ordered).toEqual(['start']);

	cleanup();
	getComputedStyle.mockRestore();
});
