/**
 * Makes the function that lets an element scroll while the pointer is past its edges, during one
 * kind of drag, and keeps what it registered.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { AllDragTypes, BaseEventPayload, CleanupFn, MonitorArgs } from '../../types.ts';

import { getWindowOf, trackWindowOf } from '../../windows/tracked-windows.ts';
import { getScheduler } from '../scheduler.ts';
import { tryOverflowScrollElements } from './try-overflow-scroll.ts';
import type { UnsafeOverflowAutoScrollArgs } from './types.ts';

export function makeApi<DragType extends AllDragTypes>({
	monitor
}: {
	monitor: (args: MonitorArgs<DragType>) => CleanupFn;
}): {
	unsafeOverflowAutoScroll: (args: UnsafeOverflowAutoScrollArgs<DragType>) => CleanupFn;
} {
	const ledger: Set<UnsafeOverflowAutoScrollArgs<DragType>> = new Set();

	function unsafeOverflowAutoScroll(args: UnsafeOverflowAutoScrollArgs<DragType>): CleanupFn {
		// each call has an entry of its own, even when the `args` object is shared between calls
		const unique = { ...args };
		ledger.add(unique);
		trackWindowOf(args.element);

		return () => ledger.delete(unique);
	}

	function onFrame({
		view,
		latestArgs,
		underUsersPointer,
		timeSinceLastFrame
	}: {
		view: Window;
		latestArgs: BaseEventPayload<DragType>;
		timeSinceLastFrame: number;
		underUsersPointer: Element | null;
	}) {
		tryOverflowScrollElements({
			input: latestArgs.location.current.input,
			source: latestArgs.source,
			// the pointer's position means nothing in another window
			entries: Array.from(ledger).filter(({ element }) => getWindowOf(element) === view),
			underUsersPointer,
			timeSinceLastFrame
		});
	}

	// scheduler is never cleaned up
	getScheduler(monitor).onFrame(onFrame);

	return {
		unsafeOverflowAutoScroll
	};
}
