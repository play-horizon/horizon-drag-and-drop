/**
 * Unit tests of drags from outside the page: element adapter.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, test } from 'vitest';
import { nextAnimationFrame } from '../../../animation-frames.ts';
import { fireEvent } from '@testing-library/dom';

import { dropTargetForExternal } from '../../../../../src/external/drop-target-for-external.ts';
import { draggable, dropTargetForElements } from '../../../../../src/element/adapter.ts';
import { elementAdapterNativeDataKey } from '../../../../../src/element/native-data-key.ts';
import { monitorForExternal } from '../../../../../src/external/monitor-for-external.ts';
import { combine } from '../../../../../src/combine.ts';
import {
	appendToBody,
	getBubbleOrderedTree,
	getElements,
	reset,
	userEvent
} from '../../../harness.ts';

afterEach(reset);

test('controlled internal drags should not trigger the external adapter', () => {
	const [draggableEl, A] = getBubbleOrderedTree();
	const [link] = getElements('a');
	// @ts-expect-error - TS18048 - Value may be undefined.
	link.href = '#hello';
	const ordered: string[] = [];

	// @ts-expect-error - TS18048/TS2345 - Value may be undefined.
	A.appendChild(link);
	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(A),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: draggableEl,
			onDragStart: () => ordered.push('draggable:start')
		}),
		dropTargetForExternal({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: A
		}),
		monitorForExternal({
			onDragStart: () => ordered.push('monitor(external):start')
		})
	);

	// @ts-expect-error - TS2345 - Value may be undefined.
	userEvent.lift(draggableEl);

	expect(ordered).toEqual(['draggable:start']);

	cleanup();
});

test('a draggable adding external drag data should not cause the native adapter to start', () => {
	const [A] = getElements('div');
	const ordered: string[] = [];

	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(A),
		monitorForExternal({
			onDragStart: () => ordered.push('monitor(external):start')
		}),
		draggable({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: A,
			getInitialDataForExternal: () => ({ 'text/plain': 'Hello world' }),
			onDragStart: () => ordered.push('draggable:start'),
			onGenerateDragPreview: () => ordered.push('draggable:preview')
		}),
		dropTargetForElements({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: A,
			onDragStart: () => ordered.push('target(element):start')
		})
	);

	const event = new DragEvent('dragstart', {
		bubbles: true,
		cancelable: true
	});
	// @ts-expect-error - TS18048 - Value may be undefined.
	A.dispatchEvent(event);

	// native data attached to event
	expect(event.dataTransfer?.types).toEqual([
		// our default type
		elementAdapterNativeDataKey,
		// the newly added type
		'text/plain'
	]);
	expect(ordered).toEqual(['draggable:preview']);
	ordered.length = 0;

	// finish the lift
	nextAnimationFrame();

	expect(ordered).toEqual(['draggable:start', 'target(element):start']);

	cleanup();
});

test('dragging a draggable into a new window should not trigger a native drag if the draggable attached no external native data', () => {
	const [A] = getElements('div');
	const ordered: string[] = [];

	const cleanup = combine(
		// @ts-expect-error - TS2345 - Value may be undefined.
		appendToBody(A),
		monitorForExternal({
			onDragStart: () => ordered.push(`monitor:start-external`),
			onDrop: () => ordered.push(`monitor:drop-external`)
		}),
		dropTargetForExternal({
			// @ts-expect-error - TS2322 - Value may be undefined.
			element: A,
			onDragEnter: () => ordered.push(`A:enter-external`),
			onDrop: () => ordered.push(`A:drop-external`)
		})
	);

	// validation: a native drag would trigger an external drag
	{
		const event = new DragEvent('dragenter', {
			bubbles: true,
			cancelable: true
		});
		event.dataTransfer?.items.add('Hello', 'text/plain');

		window.dispatchEvent(event);
		nextAnimationFrame();
		expect(ordered).toEqual(['monitor:start-external']);
		ordered.length = 0;

		// @ts-expect-error - TS2345 - Value may be undefined.
		fireEvent.dragEnter(A);
		expect(ordered).toEqual(['A:enter-external']);
		ordered.length = 0;

		// @ts-expect-error - TS2345 - Value may be undefined.
		fireEvent.drop(A);
		expect(ordered).toEqual(['A:drop-external', 'monitor:drop-external']);
		ordered.length = 0;
	}

	// actual test: the only native type is our element adapter key
	{
		const event = new DragEvent('dragenter', {
			bubbles: true,
			cancelable: true
		});
		event.dataTransfer?.items.add('', elementAdapterNativeDataKey);
		window.dispatchEvent(event);
		nextAnimationFrame();

		expect(ordered).toEqual([]);

		// @ts-expect-error - TS2345 - Value may be undefined.
		fireEvent.dragEnter(A);
		expect(ordered).toEqual([]);

		// @ts-expect-error - TS2345 - Value may be undefined.
		fireEvent.drop(A);
		expect(ordered).toEqual([]);
	}

	cleanup();
});
