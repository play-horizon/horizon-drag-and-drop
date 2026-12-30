/**
 * Registers the containers that scroll with the pointer outside them.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { AllDragTypes, BaseEventPayload, CleanupFn, MonitorArgs } from '../../types.ts';

import { getScheduler } from '../shared/scheduler.ts';
import { tryOverflowScrollElements } from './try-overflow-scroll.ts';
import type { UnsafeOverflowAutoScrollArgs } from './types.ts';

export function makeApi<DragType extends AllDragTypes>({
	monitor
}: {
	monitor: (args: MonitorArgs<DragType>) => CleanupFn;
}): {
	unsafeOverflowAutoScroll: (args: UnsafeOverflowAutoScrollArgs<DragType>) => CleanupFn;
} {
	const ledger: Map<Element, UnsafeOverflowAutoScrollArgs<DragType>> = new Map();

	function unsafeOverflowAutoScroll(args: UnsafeOverflowAutoScrollArgs<DragType>): CleanupFn {
		ledger.set(args.element, args);

		return () => ledger.delete(args.element);
	}

	function onFrame({
		latestArgs,
		underUsersPointer,
		timeSinceLastFrame
	}: {
		latestArgs: BaseEventPayload<DragType>;
		timeSinceLastFrame: number;
		underUsersPointer: Element | null;
	}) {
		tryOverflowScrollElements({
			input: latestArgs.location.current.input,
			source: latestArgs.source,
			entries: Array.from(ledger.values()),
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
