/**
 * Sends a drag's events in order, at most one `onDrag` per animation frame.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { AllDragTypes, DragLocation, DragLocationHistory, EventPayloadMap } from '../types.ts';
import { getWindowOfLocation } from './drag-windows.ts';
import { makeFrameTask } from './frame-task.ts';

<<<<<<< ours
<<<<<<< ours
const dragStart = makeFrameTask();
const drag = makeFrameTask();
||||||| the original before
import {
	type AllDragTypes,
	type DragLocation,
	type DragLocationHistory,
	type EventPayloadMap
} from '../types.ts';
||||||| the original before
import {
	type AllDragTypes,
	type DragLocation,
	type DragLocationHistory,
	type EventPayloadMap
} from '../types.ts';
=======
import type { AllDragTypes, DragLocation, DragLocationHistory, EventPayloadMap } from '../types.ts';
>>>>>>> the original at 9f7dc9f

const scheduleOnDrag = rafSchd((fn: () => void) => fn());

const dragStart = (() => {
	let scheduled: { frameId: number; fn: () => void } | null = null;

	function schedule(fn: () => void) {
		const frameId = requestAnimationFrame(() => {
			scheduled = null;
			fn();
		});
		scheduled = {
			frameId: frameId,
			fn
		};
	}
	function flush() {
		if (scheduled) {
			cancelAnimationFrame(scheduled.frameId);
			scheduled.fn();
			scheduled = null;
		}
	}

	return { schedule, flush };
})();
=======
import type { AllDragTypes, DragLocation, DragLocationHistory, EventPayloadMap } from '../types.ts';

const scheduleOnDrag = rafSchd((fn: () => void) => fn());

const dragStart = (() => {
	let scheduled: { frameId: number; fn: () => void } | null = null;

	function schedule(fn: () => void) {
		const frameId = requestAnimationFrame(() => {
			scheduled = null;
			fn();
		});
		scheduled = {
			frameId: frameId,
			fn
		};
	}
	function flush() {
		if (scheduled) {
			cancelAnimationFrame(scheduled.frameId);
			scheduled.fn();
			scheduled = null;
		}
	}

	return { schedule, flush };
})();
>>>>>>> the original at 9f7dc9f

export function makeDispatch<DragType extends AllDragTypes>({
	source,
	initial,
	dispatchEvent
}: {
	source: DragType['payload'];
	initial: DragLocation;
	dispatchEvent: <EventName extends keyof EventPayloadMap<DragType>>(args: {
		eventName: EventName;
		payload: EventPayloadMap<DragType>[EventName];
	}) => void;
}): {
	start({ nativeSetDragImage }: { nativeSetDragImage: DataTransfer['setDragImage'] | null }): void;
	dragUpdate({ current }: { current: DragLocation }): void;
	drag({ current }: { current: DragLocation }): void;
	drop({
		current,
		updatedSourcePayload
	}: {
		current: DragLocation;
		/** When dragging from an external source, we need to collect the
      drag source information again as it is often only available during
      the "drop" event */
		updatedSourcePayload: DragType['payload'] | null;
	}): void;
	/** Settles the events that wait for a frame of a window that closes, as it has no more of them. */
	closeWindow(view: Window): void;
	/** Runs `run` now, or once every listener heard of the events being sent. */
	afterEvents(run: () => void): void;
} {
	let previous: DragLocationHistory['previous'] = { dropTargets: [] };

	function safeDispatch(args: Parameters<typeof dispatchEvent>[0]) {
		dispatchEvent(args);
		previous = { dropTargets: args.payload.location.current.dropTargets };
	}

	let sendingCount = 0;
	const waiting: (() => void)[] = [];

	/** Runs `send`, which sends events that belong together, then what waited for their end. */
	function sendTogether(send: () => void) {
		sendingCount++;
		try {
			send();
		} finally {
			sendingCount--;
			while (sendingCount === 0 && waiting.length) {
				waiting.shift()?.();
			}
		}
	}

	const dispatch = {
		start({ nativeSetDragImage }: { nativeSetDragImage: DataTransfer['setDragImage'] | null }) {
			// Ensuring that both `onGenerateDragPreview` and `onDragStart` get the same location.
			// We do this so that `previous` is`[]` in `onDragStart` (which is logical)
			const location = {
				current: initial,
				previous,
				initial
			};
			sendTogether(() => {
				// a `onGenerateDragPreview` does _not_ add another entry for `previous`
				// onDragPreview
				safeDispatch({
					eventName: 'onGenerateDragPreview',
					payload: {
						source,
						location,
						nativeSetDragImage
					}
				});
				dragStart.schedule(getWindowOfLocation(initial), () =>
					sendTogether(() =>
						safeDispatch({
							eventName: 'onDragStart',
							payload: {
								source,
								location
							}
						})
					)
				);
			});
		},
		dragUpdate({ current }: { current: DragLocation }) {
			sendTogether(() => {
				dragStart.flush();
				drag.cancel();
				safeDispatch({
					eventName: 'onDropTargetChange',
					payload: {
						source,
						location: {
							initial,
							previous,
							current
						}
					}
				});
			});
		},
		drag({ current }: { current: DragLocation }) {
			drag.schedule(getWindowOfLocation(current), () =>
				sendTogether(() => {
					dragStart.flush();
					const location = {
						initial,
						previous,
						current
					};
					safeDispatch({
						eventName: 'onDrag',
						payload: {
							source,
							location
						}
					});
				})
			);
		},
		drop({
			current,
			updatedSourcePayload
		}: {
			current: DragLocation;
			/** When dragging from an external source, we need to collect the
          drag source information again as it is often only available during
          the "drop" event */
			updatedSourcePayload: DragType['payload'] | null;
		}) {
			sendTogether(() => {
				dragStart.flush();
				drag.cancel();
				safeDispatch({
					eventName: 'onDrop',
					payload: {
						source: updatedSourcePayload ?? source,
						location: {
							current,
							previous,
							initial
						}
					}
				});
			});
		},
		closeWindow(view: Window) {
			if (dragStart.isWaitingIn(view)) {
				dragStart.flush();
			}
			if (drag.isWaitingIn(view)) {
				drag.cancel();
			}
		},
		afterEvents(run: () => void) {
			if (sendingCount === 0) {
				run();
				return;
			}
			waiting.push(run);
		}
	};
	return dispatch;
}
