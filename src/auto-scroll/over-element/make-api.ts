/**
 * Makes the functions that let an element or the window scroll during one kind of drag, and keeps
 * what they registered.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { AllDragTypes, BaseEventPayload, CleanupFn, MonitorArgs } from '../../types.ts';
import { once } from '../../once.ts';

import type { ElementAutoScrollArgs, WindowAutoScrollArgs } from '../types.ts';
import { getWindowOf, trackWindowOf } from '../../windows/tracked-windows.ts';
import { getScheduler } from '../scheduler.ts';
import { tryScroll } from './try-scroll.ts';

export function makeApi<DragType extends AllDragTypes>({
	monitor
}: {
	monitor: (args: MonitorArgs<DragType>) => CleanupFn;
}): {
	autoScroll: (args: ElementAutoScrollArgs<DragType>) => CleanupFn;
	autoScrollWindow: (args?: WindowAutoScrollArgs<DragType>) => CleanupFn;
} {
	const elementRegistry: WeakMap<Element, ElementAutoScrollArgs<DragType>[]> = new WeakMap();
	const windowRegistry: Set<WindowAutoScrollArgs<DragType>> = new Set();

	function autoScroll(args: ElementAutoScrollArgs<DragType>): CleanupFn {
		// Warn during development if trying to add auto scroll to an element
		// that is not scrollable.
		// Note: this can produce a false positive when a scroll container is not
		// scrollable initially, but becomes scrollable during a drag.
		// I thought of adding the warning as I think it would be a more common pitfall
		// to accidentally register auto scrolling on the wrong element
		// If requested, we could provide a mechanism to opt out of this warning
		if (process.env.NODE_ENV !== 'production') {
			const { overflowX, overflowY }: CSSStyleDeclaration = getWindowOf(
				args.element
			).getComputedStyle(args.element);
			const isScrollable =
				overflowX === 'auto' ||
				overflowX === 'scroll' ||
				overflowY === 'auto' ||
				overflowY === 'scroll';
			if (!isScrollable) {
				console.warn(
					'Auto scrolling has been attached to an element that appears not to be scrollable',
					{ element: args.element, overflowX, overflowY }
				);
			}
		}

		const { element } = args;
		// each call has an entry of its own, even when the `args` object is shared between calls
		const unique = { ...args };
		elementRegistry.set(element, [...findEntries(element), unique]);
		trackWindowOf(element);

		return once(() => {
			elementRegistry.set(
				element,
				findEntries(element).filter((entry) => entry !== unique)
			);
		});
	}

	function autoScrollWindow(args: WindowAutoScrollArgs<DragType> = {}): CleanupFn {
		// Putting `args` in a unique object so that
		// each call will create a unique entry, even if a consumer
		// shares the `args` object between calls.
		// Just being safe here.
		const unique = { ...args };
		windowRegistry.add(unique);

		function cleanup() {
			windowRegistry.delete(unique);
		}

		return once(cleanup);
	}

	function findEntries(element: Element): ElementAutoScrollArgs<DragType>[] {
		return elementRegistry.get(element) ?? [];
	}

	function getWindowScrollEntries(): WindowAutoScrollArgs<DragType>[] {
		return Array.from(windowRegistry);
	}

	function onFrame({
		view,
		latestArgs,
		underUsersPointer,
		timeSinceLastFrame
	}: {
		view: Window;
		latestArgs: BaseEventPayload<DragType>;
		underUsersPointer: Element | null;
		timeSinceLastFrame: number;
	}) {
		tryScroll({
			view,
			input: latestArgs.location.current.input,
			source: latestArgs.source,
			findEntries,
			underUsersPointer,
			timeSinceLastFrame,
			getWindowScrollEntries
		});
	}

	getScheduler(monitor).onFrame(onFrame);

	return {
		autoScroll,
		autoScrollWindow
	};
}
