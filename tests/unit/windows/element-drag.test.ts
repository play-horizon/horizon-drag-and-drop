/**
 * Unit tests of dragged elements: in a second window, from one window to the other, and when a
 * window closes.
 * @module
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { combine } from '../../../src/combine.ts';
import {
	draggable,
	dropTargetForElements,
	monitorForElements
} from '../../../src/element/adapter.ts';
import type { CleanupFn } from '../../../src/types.ts';
import { nextAnimationFrame } from '../animation-frames.ts';
import { reset } from '../harness.ts';
import { fireDrag, lift, moveOver, openWindow, type SecondWindow } from './harness.ts';

let second: SecondWindow;
let events: string[];
let cleanups: CleanupFn[];

beforeEach(() => {
	second = openWindow();
	events = [];
	cleanups = [
		monitorForElements({
			onDragStart: () => events.push('start'),
			onDrag: ({ location }) => events.push(`drag at ${location.current.input.clientX}`),
			onDropTargetChange: ({ location }) =>
				events.push(`over ${location.current.dropTargets.map(({ data }) => data.name).join()}`),
			onDrop: ({ location }) =>
				events.push(`drop on ${location.current.dropTargets.map(({ data }) => data.name).join()}`)
		})
	];
});

afterEach(() => {
	cleanups.forEach((cleanup) => cleanup());
	second.close();
	reset();
});

function addToMain<TagName extends 'div' | 'svg'>(tagName: TagName): HTMLElement {
	const element = document.createElement(tagName);
	document.body.append(element);
	cleanups.push(() => element.remove());
	return element;
}

/** An element that can be dragged and dropped on. */
function register(element: HTMLElement, name: string, isSticky = false): HTMLElement {
	cleanups.push(
		combine(
			draggable({ element }),
			dropTargetForElements({ element, getData: () => ({ name }), getIsSticky: () => isSticky })
		)
	);
	return element;
}

it('should drag within the second window', () => {
	const source = register(second.add('div'), 'source');
	const target = register(second.add('div'), 'target');

	lift(source);
	moveOver(target, { x: 5 });
	fireDrag(target, 'drop', { x: 6 });

	expect(events).toEqual(['start', 'over target', 'drag at 5', 'drop on target']);
});

it('should drag from the second window to the main one', () => {
	const source = register(second.add('div'), 'source');
	const target = register(addToMain('div'), 'target');

	lift(source);
	fireDrag(source, 'dragleave');
	moveOver(target, { x: 5 });
	const drop = fireDrag(target, 'drop');
	fireDrag(source, 'dragend');

	expect(events).toEqual(['start', 'over ', 'over target', 'drag at 5', 'drop on target']);
	expect(drop.defaultPrevented).toBe(true);
});

it('should drag from the main window to the second one, and back', () => {
	const source = register(addToMain('div'), 'source');
	const target = register(second.add('div'), 'target');

	lift(source);
	fireDrag(source, 'dragleave');
	moveOver(target, { x: 5 });
	fireDrag(target, 'dragleave');
	moveOver(source, { x: 7 });
	fireDrag(source, 'drop');

	expect(events).toEqual([
		'start',
		'over ',
		'over target',
		'drag at 5',
		'over ',
		'over source',
		'drag at 7',
		'drop on source'
	]);
});

it('should keep the drop target of the window entered when the other window hears of it last', () => {
	const source = register(addToMain('div'), 'source');
	const target = register(second.add('div'), 'target');

	lift(source);
	fireDrag(target, 'dragenter');
	fireDrag(source, 'dragleave');
	fireDrag(target, 'drop');

	expect(events).toEqual(['start', 'over target', 'drop on target']);
});

it('should not keep a sticky drop target of another window', () => {
	const source = register(addToMain('div'), 'source', true);
	register(second.add('div'), 'target');
	const besideTarget = second.add('div');

	lift(source);
	moveOver(besideTarget, { x: 5 });

	expect(events).toEqual(['start', 'over ', 'drag at 5']);
	fireDrag(source, 'dragend');
});

it("should start a drag from a drag handle under the second window's pointer", () => {
	const element = second.add('div');
	const dragHandle = second.view.document.createElement('span');
	element.append(dragHandle);
	cleanups.push(draggable({ element, dragHandle }));

	second.view.document.elementsFromPoint = () => [element];
	expect(fireDrag(element, 'dragstart').defaultPrevented).toBe(true);

	second.view.document.elementsFromPoint = () => [dragHandle, element];
	lift(element);
	expect(events).toEqual(['start']);
	fireDrag(element, 'dragend');
});

it('should end the drag when the window it started from closes', () => {
	const source = register(second.add('div'), 'source');
	const target = register(addToMain('div'), 'target');

	lift(source);
	moveOver(target, { x: 5 });
	events.length = 0;
	second.close();
	expect(events).toEqual(['over ', 'drop on ']);
	events.length = 0;

	lift(target);
	fireDrag(target, 'drop');
	expect(events).toEqual(['start', 'drop on target']);
});

it('should end the drag when the window it started from closed without telling its page', () => {
	const source = register(second.add('div'), 'source');
	const target = register(addToMain('div'), 'target');

	lift(source);
	moveOver(target, { x: 5 });
	events.length = 0;
	second.closeSilently();
	moveOver(target, { x: 6 });
	expect(events).toEqual(['over ', 'drop on ']);

	// its page is told once the button is released
	second.close();
	expect(events).toEqual(['over ', 'drop on ']);
});

it('should tell no target of a drag that ends as the pointer enters it', () => {
	const source = register(second.add('div'), 'source');
	const target = addToMain('div');
	const onDragEnter = vi.fn();
	cleanups.push(dropTargetForElements({ element: target, onDragEnter }));

	lift(source);
	second.closeSilently();
	const enter = fireDrag(target, 'dragenter');

	expect(events.at(-1)).toBe('drop on ');
	expect(onDragEnter).not.toHaveBeenCalled();
	expect(enter.defaultPrevented).toBe(false);
});

it.each(['source', 'target'] as const)(
	'should cancel a drop made just after the window of its %s closed without telling its page',
	(closed) => {
		const inSecond = register(second.add('div'), 'in second');
		const inMain = register(addToMain('div'), 'in main');
		const [source, target] = closed === 'source' ? [inSecond, inMain] : [inMain, inSecond];

		lift(source);
		moveOver(target);
		events.length = 0;
		second.closeSilently();
		fireDrag(target, 'drop');
		fireDrag(source, 'dragend');

		expect(events).toEqual(['over ', 'drop on ']);
	}
);

it('should end the drag before its start was told when its window closes', () => {
	const source = register(second.add('div'), 'source');

	fireDrag(source, 'dragstart');
	second.close();

	expect(events).toEqual(['start', 'over ', 'drop on ']);
});

it('should leave the targets of a window that closed without telling its page', () => {
	const source = register(addToMain('div'), 'source');
	const target = register(second.add('div'), 'target');

	lift(source);
	moveOver(target);
	events.length = 0;
	second.closeSilently();
	fireDrag(target, 'dragover');
	fireDrag(target, 'dragenter');
	fireDrag(target, 'dragover');
	expect(events).toEqual(['over ']);

	moveOver(source, { x: 7 });
	fireDrag(source, 'drop');
	expect(events).toEqual(['over ', 'over source', 'drag at 7', 'drop on source']);
});

it('should go on with the drag when the window under the pointer closes', () => {
	const source = register(addToMain('div'), 'source');
	const target = register(second.add('div'), 'target');

	lift(source);
	fireDrag(target, 'dragenter');
	// its frame never comes
	fireDrag(target, 'dragover', { x: 5 });
	events.length = 0;
	second.close();
	expect(events).toEqual(['over ']);

	moveOver(source, { x: 7 });
	fireDrag(source, 'drop');
	expect(events).toEqual(['over ', 'over source', 'drag at 7', 'drop on source']);
});

it('should end the drag once when its drop closes the window it started from', () => {
	const source = second.add('div');
	const target = addToMain('div');
	const drops: number[] = [];
	cleanups.push(
		draggable({
			element: source,
			onDrop: ({ location }) => drops.push(location.current.dropTargets.length)
		}),
		dropTargetForElements({
			element: target,
			getData: () => ({ name: 'target' }),
			onDrop: second.close
		})
	);

	lift(source);
	moveOver(target, { x: 5 });
	fireDrag(target, 'drop');

	expect(drops).toEqual([1]);
	expect(events).toEqual(['start', 'over target', 'drag at 5', 'drop on target']);
});

it('should tell every listener of an event before the window one of them closed', () => {
	const source = second.add('div');
	const outer = addToMain('div');
	const inner = document.createElement('div');
	outer.append(inner);
	const told: string[] = [];
	cleanups.push(
		draggable({
			element: source,
			onDrag: () => told.push('source drag'),
			onDrop: () => told.push('source drop')
		}),
		...[inner, outer].map((element) => {
			const name = element === inner ? 'inner' : 'outer';
			return dropTargetForElements({
				element,
				onDragEnter() {
					told.push(`${name} enter`);
					if (element === inner) {
						second.close();
					}
				},
				onDragLeave: () => told.push(`${name} leave`)
			});
		})
	);

	lift(source);
	fireDrag(inner, 'dragover');
	nextAnimationFrame();

	expect(told).toEqual(['inner enter', 'outer enter', 'inner leave', 'outer leave', 'source drop']);
});

it('should tell every monitor of an event before the window one of them closed', () => {
	const source = register(second.add('div'), 'source');
	const target = register(addToMain('div'), 'target');
	cleanups.unshift(monitorForElements({ onDrag: second.close }));
	cleanups.push(monitorForElements({ onDrag: () => events.push('second monitor') }));

	lift(source);
	moveOver(target, { x: 5 });

	expect(events).toEqual([
		'start',
		'over target',
		'drag at 5',
		'second monitor',
		'over ',
		'drop on '
	]);
});

it('should tell of the drop target reached before the window that the start of the drag closed', () => {
	const source = second.add('div');
	const target = register(addToMain('div'), 'target');
	cleanups.push(draggable({ element: source, onDragStart: second.close }));

	fireDrag(source, 'dragstart');
	fireDrag(target, 'dragenter');

	expect(events).toEqual(['start', 'over target', 'over ', 'drop on ']);
});

it('should give the last position in the window under the pointer when a drag is cancelled', () => {
	const source = register(second.add('div'), 'source');
	const target = register(addToMain('div'), 'target');
	const positions: number[] = [];
	cleanups.push(
		monitorForElements({ onDrop: ({ location }) => positions.push(location.current.input.clientX) })
	);

	lift(source);
	moveOver(target, { x: 5 });
	fireDrag(source, 'dragend', { x: 900 });
	lift(source);
	fireDrag(source, 'dragend', { x: 7 });

	expect(positions).toEqual([5, 7]);
});

for (const event of ['onDrop', 'onDragLeave'] as const) {
	it(`should let the next drag start after ${event} threw`, () => {
		const source = register(second.add('div'), 'source');
		const target = addToMain('div');
		const broken = vi.fn(() => {
			throw new Error('broken');
		});
		cleanups.push(dropTargetForElements({ element: target, [event]: broken }));
		const onError = vi.fn((error: ErrorEvent) => error.preventDefault());
		window.addEventListener('error', onError);
		second.view.addEventListener('error', onError);

		lift(source);
		moveOver(target);
		fireDrag(event === 'onDrop' ? target : source, event === 'onDrop' ? 'drop' : 'dragend');
		expect(broken).toHaveBeenCalledTimes(1);
		broken.mockImplementation(() => undefined as never);
		fireDrag(source, 'dragend');
		events.length = 0;

		lift(source);
		expect(events).toEqual(['start']);
		fireDrag(source, 'dragend');
		window.removeEventListener('error', onError);
		expect(onError).toHaveBeenCalledTimes(1);
	});
}

it('should drop the move that waits for a frame of a window that closes', () => {
	const source = register(addToMain('div'), 'source');
	const besideTargets = second.add('div');
	cleanups.push(dropTargetForElements({ element: second.add('div') }));

	lift(source);
	fireDrag(source, 'dragleave');
	fireDrag(besideTargets, 'dragenter');
	fireDrag(besideTargets, 'dragover', { x: 5 });
	const cancelFrame = vi.spyOn(second.view, 'cancelAnimationFrame');
	second.close();
	expect(cancelFrame).toHaveBeenCalledTimes(1);

	// a page of another origin that comes in the window refuses every call
	cancelFrame.mockImplementation(() => {
		throw new Error('blocked');
	});
	moveOver(source, { x: 7 });
	fireDrag(source, 'drop');
	expect(events).toEqual(['start', 'over ', 'over source', 'drag at 7', 'drop on source']);
});

it("should tell of the drag in the frames of the pointer's window", () => {
	const source = register(second.add('div'), 'source');
	const target = register(addToMain('div'), 'target');

	fireDrag(source, 'dragstart');
	nextAnimationFrame();
	expect(events).toEqual([]);
	nextAnimationFrame(second.view);
	expect(events).toEqual(['start']);

	fireDrag(source, 'dragover', { x: 1 });
	fireDrag(target, 'dragenter', { x: 2 });
	fireDrag(target, 'dragover', { x: 2 });
	nextAnimationFrame(second.view);
	expect(events).toEqual(['start', 'over target']);
	nextAnimationFrame();
	expect(events).toEqual(['start', 'over target', 'drag at 2']);

	fireDrag(source, 'dragend');
});
