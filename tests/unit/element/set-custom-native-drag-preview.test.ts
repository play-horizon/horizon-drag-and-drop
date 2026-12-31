/**
 * Unit tests of elements: set custom native drag preview.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextAnimationFrame } from '../animation-frames.ts';
import { fireEvent } from '@testing-library/dom';
import assert from 'node:assert/strict';

import { draggable, type ElementEventPayloadMap } from '../../../src/element/adapter.ts';
import { combine } from '../../../src/combine.ts';
import { setCustomNativeDragPreview } from '../../../src/element/drag-preview/set-custom-native-drag-preview.ts';
import {
	appendToBody,
	getElements,
	getRect,
	reset,
	setBoundingClientRect,
	userEvent
} from '../harness.ts';

/**
 * Note: I have tested what I can about custom native drag previews in this file.
 * Ideally we would have VR tests that ensured the custom native drag preview
 * behaved how we expected in lots of scenarios. However, our VR testing today
 * does not capture native drag previews as drag previews are rendered outside of
 * the browser window on a separate native layer.
 */

afterEach(reset);

describe('cleanup in `onDragStart`', () => {
	it('should remove the container element from the body', () => {
		const [A] = getElements('div');
		const ordered: string[] = [];
		let pointerToContainer: HTMLElement | null = null;
		const cleanup = combine(
			// @ts-expect-error - TS2345 - Value may be undefined.
			appendToBody(A),
			draggable({
				// @ts-expect-error - TS2322 - Value may be undefined.
				element: A,
				onGenerateDragPreview({ nativeSetDragImage }) {
					ordered.push('preview');
					setCustomNativeDragPreview({
						render({ container }) {
							pointerToContainer = container;
							const preview = document.createElement('div');
							container.appendChild(preview);
						},
						nativeSetDragImage
					});
				},
				onDragStart: () => ordered.push('start')
			})
		);

		// @ts-expect-error - TS2345 - Value may be undefined.
		fireEvent.dragStart(A);

		expect(ordered).toEqual(['preview']);
		ordered.length = 0;
		expect(document.body.contains(pointerToContainer)).toBe(true);

		// After lift we expect `container` is removed from the `document.body`
		nextAnimationFrame();
		expect(document.body.contains(pointerToContainer)).toBe(false);
		expect(ordered).toEqual(['start']);

		cleanup();
	});

	it('should only call the cleanup function once', () => {
		const [A] = getElements('div');
		const ordered: string[] = [];
		let useCustomNativeDragPreview = true;
		const cleanup = combine(
			// @ts-expect-error - TS2345 - Value may be undefined.
			appendToBody(A),
			draggable({
				// @ts-expect-error - TS2322 - Value may be undefined.
				element: A,
				onGenerateDragPreview({ nativeSetDragImage }) {
					ordered.push('preview');
					if (useCustomNativeDragPreview) {
						setCustomNativeDragPreview({
							render({ container }) {
								const preview = document.createElement('div');
								container.appendChild(preview);
								return () => ordered.push('preview-cleanup');
							},
							nativeSetDragImage
						});
					}
				},
				onDragStart: () => ordered.push('start'),
				onDrop: () => ordered.push('drop')
			})
		);

		// @ts-expect-error - TS2345 - Value may be undefined.
		fireEvent.dragStart(A);

		expect(ordered).toEqual(['preview']);
		ordered.length = 0;

		// After lift we expect `container` is removed from the `document.body`
		nextAnimationFrame();
		expect(ordered).toEqual(['start', 'preview-cleanup']);
		ordered.length = 0;

		userEvent.cancel();
		expect(ordered).toEqual(['drop']);
		ordered.length = 0;

		// Start another drag, this time not using a custom drag preview
		// Our old function should not be called again
		useCustomNativeDragPreview = false;
		// @ts-expect-error - TS2345 - Value may be undefined.
		userEvent.lift(A);
		userEvent.cancel();
		expect(ordered).toEqual(['preview', 'start', 'drop']);

		cleanup();
	});
});

it('should allow custom placement of the drag preview', async () => {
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
	const previewOffset = { x: 1000, y: 2000 };
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(A),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: A,
			onGenerateDragPreview({ nativeSetDragImage }) {
				ordered.push('preview');
				setCustomNativeDragPreview({
					getOffset: () => previewOffset,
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
		previewOffset.x,
		previewOffset.y
	);

	nextAnimationFrame();
	expect(ordered).toEqual(['start']);

	cleanup();
});

it('should use the default placement function when none is provided', async () => {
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
	// default: positioned on `{x: 0, y: 0}`
	expect(setImageMock).toHaveBeenNthCalledWith(1, pointerToContainer, 0, 0);

	nextAnimationFrame();
	expect(ordered).toEqual(['start']);

	cleanup();
});

it('should call getOffset after a microtask (some frameworks render after a microtask)', async () => {
	const [A] = getElements('div');
	const ordered: string[] = [];
	let pointerToContainer: HTMLElement | null = null;
	const rect: DOMRect = getRect({ top: 0, bottom: 100, left: 0, right: 20 });
	const previewOffset = { x: 1000, y: 2000 };
	const setImageMock = vi.fn();
	const getOffset = () => {
		ordered.push('getOffset');
		return previewOffset;
	};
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
					getOffset: getOffset,
					render({ container }) {
						pointerToContainer = container;
						ordered.push('render');

						// faking react@18 behaviour
						queueMicrotask(() => {
							ordered.push('render:next-microtask');
							setBoundingClientRect(container, rect);
							const preview = document.createElement('div');
							container.appendChild(preview);
						});
					},
					nativeSetDragImage: makeMock(nativeSetDragImage)
				});
			},
			onDragStart: () => ordered.push('start')
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	fireEvent.dragStart(A);

	expect(ordered).toEqual(['preview', 'render']);
	ordered.length = 0;

	// setDragImage not called until the next microtask for framework compatibility
	await Promise.resolve();

	expect(ordered).toEqual(['render:next-microtask', 'getOffset']);
	ordered.length = 0;

	expect(setImageMock).toHaveBeenNthCalledWith(
		1,
		pointerToContainer,
		previewOffset.x,
		previewOffset.y
	);

	nextAnimationFrame();
	expect(ordered).toEqual(['start']);

	cleanup();
});
