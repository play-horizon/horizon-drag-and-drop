/**
 * The adapter of drags that start outside the page.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { bind, bindAll } from 'bind-event-listener';

import type {
	AdapterAPI,
<<<<<<< ours
<<<<<<< ours
	CleanupFn,
	DropTargetArgs,
	ExternalDragPayload,
	ExternalDragType,
	MonitorArgs
||||||| the original before
import {
	type AdapterAPI,
	type BaseEventPayload,
	type CleanupFn,
	type DropTargetArgs,
	type DropTargetEventBasePayload,
	type DropTargetEventPayloadMap,
	type DropTargetGetFeedbackArgs,
	type EventPayloadMap,
	type ExternalDragPayload,
	type ExternalDragType,
	type MonitorArgs,
	type MonitorGetFeedbackArgs
=======
	BaseEventPayload,
	CleanupFn,
	DropTargetArgs,
	DropTargetEventBasePayload,
	DropTargetEventPayloadMap,
	DropTargetGetFeedbackArgs,
	EventPayloadMap,
	ExternalDragPayload,
	ExternalDragType,
	MonitorArgs,
	MonitorGetFeedbackArgs
>>>>>>> the original at 9f7dc9f
||||||| the original before
import {
	type AdapterAPI,
	type BaseEventPayload,
	type CleanupFn,
	type DropTargetArgs,
	type DropTargetEventBasePayload,
	type DropTargetEventPayloadMap,
	type DropTargetGetFeedbackArgs,
	type EventPayloadMap,
	type ExternalDragPayload,
	type ExternalDragType,
	type MonitorArgs,
	type MonitorGetFeedbackArgs
=======
	BaseEventPayload,
	CleanupFn,
	DropTargetArgs,
	DropTargetEventBasePayload,
	DropTargetEventPayloadMap,
	DropTargetGetFeedbackArgs,
	EventPayloadMap,
	ExternalDragPayload,
	ExternalDragType,
	MonitorArgs,
	MonitorGetFeedbackArgs
>>>>>>> the original at 9f7dc9f
} from '../types.ts';
import { makeAdapter } from '../drag/make-adapter.ts';
import { warnAboutMissingDataTransfer } from '../drag/warn-about-missing-data-transfer.ts';
import { isEnteringWindow } from '../windows/is-entering-window.ts';
import { getBindingsForBrokenDrags } from '../drag/detect-broken-drag.ts';
import { bindInEveryWindow, onWindowClose } from '../windows/tracked-windows.ts';
import { getAvailableItems } from './get-available-items.ts';
import { getAvailableTypes } from './get-available-types.ts';
import { isAnAvailableType } from './is-an-available-type.ts';

let didDragStartLocally: boolean = false;

export const adapter: {
	registerUsage: () => CleanupFn;
	dropTarget: (args: DropTargetArgs<ExternalDragType>) => CleanupFn;
	monitor: (args: MonitorArgs<ExternalDragType>) => CleanupFn;
} = makeAdapter<ExternalDragType>({
	typeKey: 'external',
	// for external drags, we are generally making a copy of something that is being dragged
	defaultDropEffect: 'copy',
	mount(api: AdapterAPI<ExternalDragType>): CleanupFn {
		// Binding to the `window` so that the element adapter
		// has a chance to get in first on the`document`.
		// We are giving preference to the element adapter.
		return bindInEveryWindow((view) =>
			bind(view, {
				type: 'dragenter',
				listener(event: DragEvent) {
					// drag operation was started within the document, it won't be an "external" drag
					if (didDragStartLocally) {
						return;
					}

					// Note: not checking if event was cancelled (`event.defaultPrevented`) as
					// cancelling a "dragenter" accepts the drag operation (not prevent it)

					// Something has gone wrong with our drag event
					if (!event.dataTransfer) {
						warnAboutMissingDataTransfer();
						return;
					}

					if (!api.canStart(event)) {
						return;
					}

					if (!isEnteringWindow({ view, dragEnter: event })) {
						return;
					}

					// Note: not checking types for `elementAdapterNativeDataKey` as we expect to see that
					// key when this library started the drag in another page
					const types = getAvailableTypes(event.dataTransfer);

					if (!types.length) {
						return;
					}
					const locked: ExternalDragPayload = {
						types,
						items: [],
						getStringData: () => null
					};

					api.start({
						view,
						event,
						dragType: {
							type: 'external',
							startedFrom: 'external',
							payload: locked,
							getDropPayload(event): ExternalDragPayload {
								// this would be a platform error
								// trying to handle it gracefully rather than throwing (for now)
								if (!event.dataTransfer) {
									return locked;
								}

								const items = getAvailableItems(event.dataTransfer);
								// need to use `.bind` as `getData` is required
								// to be run with `event.dataTransfer` as the "this" context
								const nativeGetData = event.dataTransfer.getData.bind(event.dataTransfer);
								return {
									types,
									items,
									// return `null` if there is no result, otherwise string
									getStringData(mediaType: string): string | null {
										// not dragging the requested type
										// return `null` (no result)
										if (!types.includes(mediaType)) {
											return null;
										}

										// nativeGetData will return `""` when there is no value,
										// but at this point we know we will only get explicitly set
										// values back as we have checked the `types`.
										// `""` can be an explicitly set value.
										const value = nativeGetData(mediaType);

										// not exposing data for unavailable types
										if (!isAnAvailableType({ type: mediaType, value })) {
											return null;
										}

										return value;
									}
								};
							}
						}
					});
				}
			})
		);
	}
});

(function startup() {
	// server side rendering check
	if (typeof window === 'undefined') {
		return;
	}

	// A shared single usage registration as we want to capture
	// all external drag operations, even if there are no drop targets
	// on the page yet
	adapter.registerUsage();

	type State =
		| {
				type: 'idle';
		  }
		| {
				type: 'dragging';
				source: Window;
				cleanup: () => void;
		  };

	// independently of the adapters, we need to keep track of
	// all drag operations so that we can know if a drag operation
	// has started locally

	const idle: State = { type: 'idle' };
	let state: State = idle;

	function clear() {
		if (state.type !== 'dragging') {
			return;
		}
		didDragStartLocally = false;
		state.cleanup();
		state = idle;
	}

	function bindEndEvents() {
		return bindInEveryWindow((view) =>
			bindAll(
				view,
				[
					{
						type: 'dragend',
						listener: clear
					},
					...getBindingsForBrokenDrags({ onDragEnd: clear })
				],
				// we want to make sure we get all the events,
				// and this helps avoid not seeing events when folks stop
				// them later on the event path
				{ capture: true }
			)
		);
	}

	// we always keep this event listener active
	bindInEveryWindow((view) =>
		bind(view, {
			type: 'dragstart',
			listener() {
				// something bad has happened if this is true!
				if (state.type !== 'idle') {
					return;
				}
				// set our global flag
				didDragStartLocally = true;

				state = {
					type: 'dragging',
					source: view,
					cleanup: bindEndEvents()
				};
			},
			// binding in the capture phase so these listeners are called
			// before our listeners in the adapters `mount` function
			options: { capture: true }
		})
	);

	// the "dragend" of a drag is sent to the window it started from
	onWindowClose((view) => {
		if (state.type === 'dragging' && state.source === view) {
			clear();
		}
	});
})();
