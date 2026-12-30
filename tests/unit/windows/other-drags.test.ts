/**
 * Unit tests of the drags of files and text through a second window, and of the drops nothing takes.
 * @module
 */
import { afterEach, beforeEach, expect, it } from 'vitest';
import { combine } from '../../../src/combine.ts';
import { draggable, dropTargetForElements } from '../../../src/element/index.ts';
import { dropTargetForExternal, getText, monitorForExternal } from '../../../src/external/index.ts';
import { preventUnhandled } from '../../../src/prevent-unhandled.ts';
import {
	dropTargetForTextSelection,
	monitorForTextSelection
} from '../../../src/text-selection/index.ts';
import type { CleanupFn } from '../../../src/types.ts';
import { nextAnimationFrame } from '../animation-frames.ts';
import { appendToBody, reset } from '../harness.ts';
import { fireDrag, lift, openWindow, type SecondWindow } from './harness.ts';

let second: SecondWindow;
let inSecond: HTMLElement;
let inMain: HTMLElement;
let events: string[];
let cleanup: CleanupFn;

beforeEach(() => {
	second = openWindow();
	inSecond = second.add('div');
	inMain = document.createElement('div');
	events = [];
	cleanup = combine(
		appendToBody(inMain),
		monitorForExternal({
			onDragStart: () => events.push('external start'),
			onDrop: ({ location }) =>
				events.push(`external drop on ${location.current.dropTargets.length}`)
		}),
		monitorForTextSelection({
			onDragStart: ({ source }) => events.push(`text start ${source.plain}`),
			onDrop: ({ location }) => events.push(`text drop on ${location.current.dropTargets.length}`)
		})
	);
});

afterEach(() => {
	preventUnhandled.stop();
	cleanup();
	second.close();
	reset();
});

it('should take a drag from outside in the second window', () => {
	const texts: (string | null)[] = [];
	const unbind = dropTargetForExternal({
		element: inSecond,
		onDrop: ({ source }) => texts.push(getText({ source }))
	});

	fireDrag(inSecond, 'dragenter', { text: 'hello' });
	fireDrag(inSecond, 'dragover');
	fireDrag(inSecond, 'drop', { text: 'hello' });

	expect(events).toEqual(['external start', 'external drop on 1']);
	expect(texts).toEqual(['hello']);
	unbind();
});

it('should start a drag from outside again when it goes to another window', () => {
	const unbind = combine(
		dropTargetForExternal({ element: inMain }),
		dropTargetForExternal({ element: inSecond })
	);

	fireDrag(inMain, 'dragenter', { text: 'hello' });
	fireDrag(inMain, 'dragleave');
	fireDrag(inSecond, 'dragenter', { text: 'hello' });
	fireDrag(inSecond, 'dragover');
	fireDrag(inSecond, 'drop', { text: 'hello' });

	expect(events).toEqual([
		'external start',
		'external drop on 0',
		'external start',
		'external drop on 1'
	]);
	unbind();
});

it('should not take a drag of the second window for one from outside', () => {
	const unbind = combine(
		dropTargetForExternal({ element: inMain }),
		dropTargetForExternal({ element: inSecond })
	);

	// an image or a link, which the browser drags by itself
	fireDrag(inSecond, 'dragstart');
	fireDrag(inMain, 'dragenter', { text: 'link' });
	nextAnimationFrame();
	expect(events).toEqual([]);

	fireDrag(inSecond, 'dragend');
	fireDrag(inMain, 'dragenter', { text: 'link' });
	nextAnimationFrame();
	expect(events).toEqual(['external start']);
	fireDrag(inMain, 'dragleave');
	unbind();
});

it('should take a drag from outside after the window of another drag closed', () => {
	const unbind = dropTargetForExternal({ element: inSecond });

	fireDrag(inSecond, 'dragstart');
	second.close();
	fireDrag(inMain, 'dragenter', { text: 'hello' });
	nextAnimationFrame();

	expect(events).toEqual(['external start']);
	fireDrag(inMain, 'dragleave');
	unbind();
});

it('should go on with a drag from outside when a window it left closes', () => {
	const unbind = combine(
		dropTargetForExternal({ element: inMain }),
		dropTargetForExternal({ element: inSecond })
	);

	fireDrag(inSecond, 'dragenter', { text: 'hello' });
	// the window entered hears of the drag before the one left
	fireDrag(inMain, 'dragenter', { text: 'hello' });
	fireDrag(inSecond, 'dragleave');
	second.close();
	const drop = fireDrag(inMain, 'drop', { text: 'hello' });

	expect(events).toEqual(['external start', 'external drop on 1']);
	expect(drop.defaultPrevented).toBe(true);
	unbind();
});

it('should end a drag from outside when the window under the pointer closes', () => {
	const unbind = combine(
		dropTargetForExternal({ element: inMain }),
		dropTargetForExternal({ element: inSecond })
	);

	fireDrag(inMain, 'dragenter', { text: 'hello' });
	fireDrag(inSecond, 'dragenter', { text: 'hello' });
	fireDrag(inMain, 'dragleave');
	second.close();

	expect(events).toEqual(['external start', 'external drop on 0']);
	unbind();
});

it('should end a drag from outside when the window it left closed without telling its page', () => {
	const unbind = combine(
		dropTargetForExternal({ element: inMain }),
		dropTargetForExternal({ element: inSecond })
	);

	fireDrag(inSecond, 'dragenter', { text: 'hello' });
	second.closeSilently();
	fireDrag(inMain, 'dragenter', { text: 'hello' });
	expect(events).toEqual(['external start', 'external drop on 0']);

	fireDrag(inMain, 'dragover');
	fireDrag(inMain, 'drop', { text: 'hello' });
	expect(events).toEqual([
		'external start',
		'external drop on 0',
		'external start',
		'external drop on 1'
	]);
	unbind();
});

it('should tell of the start of a drag from outside when the window it entered first closes', () => {
	const unbind = dropTargetForExternal({ element: inSecond, canDrop: () => false });

	fireDrag(inSecond, 'dragenter', { text: 'hello' });
	fireDrag(inMain, 'dragenter', { text: 'hello' });
	second.close();
	expect(events).toEqual(['external start']);

	fireDrag(inMain, 'dragleave');
	expect(events).toEqual(['external start', 'external drop on 0']);
	unbind();
});

it('should end a drag from outside once when its drop closes the window', () => {
	const unbind = combine(
		dropTargetForExternal({ element: inMain }),
		dropTargetForExternal({ element: inSecond, onDrop: second.close })
	);

	fireDrag(inMain, 'dragenter', { text: 'hello' });
	fireDrag(inSecond, 'dragenter', { text: 'hello' });
	fireDrag(inSecond, 'drop', { text: 'hello' });

	expect(events).toEqual(['external start', 'external drop on 1']);
	unbind();
});

it('should drag a text selection from the second window to the main one', () => {
	const unbind = combine(
		dropTargetForTextSelection({ element: inMain }),
		dropTargetForTextSelection({ element: inSecond })
	);
	const text = second.view.document.createTextNode('hello');
	inSecond.append(text);

	fireDrag(text, 'dragstart', { text: 'hello' });
	fireDrag(inMain, 'dragenter');
	fireDrag(inMain, 'drop');

	expect(events).toEqual(['text start hello', 'text drop on 1']);
	unbind();
});

it('should keep the browser from taking a drop in either window', () => {
	const unbind = combine(
		draggable({ element: inMain }),
		dropTargetForElements({ element: inSecond, canDrop: () => false })
	);

	lift(inMain);
	expect(fireDrag(inSecond, 'dragover').defaultPrevented).toBe(false);
	preventUnhandled.start();
	expect(fireDrag(inSecond, 'dragover').defaultPrevented).toBe(true);
	expect(fireDrag(inSecond, 'drop').defaultPrevented).toBe(true);

	// the drop ended it, in every window
	expect(fireDrag(inMain, 'dragover').defaultPrevented).toBe(false);
	unbind();
});
