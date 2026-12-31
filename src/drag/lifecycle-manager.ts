/**
 * The one drag that can be active: starts it, follows it through the browser's events and ends it.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { bindAll } from 'bind-event-listener';

import { getElementFromPointWithoutHoneypot } from '../honey-pot/get-element-from-point-without-honey-pot.ts';
import { isHoneyPotElement } from '../honey-pot/is-honey-pot-element.ts';
import type {
	AllDragTypes,
	DragLocation,
	DropTargetAPI,
	DropTargetRecord,
	EventPayloadMap,
	Input
} from '../types.ts';
import { isLeavingWindow } from '../windows/is-leaving-window.ts';
import {
	bindInEveryWindow,
	forgetClosedWindows,
	onWindowClose
} from '../windows/tracked-windows.ts';
import { getBindingsForBrokenDrags } from './detect-broken-drag.ts';
import { getWindowOfLocation, locateIn, setSourceWindow } from './drag-windows.ts';
import { getInput } from './get-input.ts';
import { makeDispatch } from './dispatch-consumer-event.ts';

const globalState = {
	isActive: false
};

function canStart(): boolean {
	return !globalState.isActive;
}

function getNativeSetDragImage(event: DragEvent): DataTransfer['setDragImage'] | null {
	if (event.dataTransfer) {
		// need to use `.bind` as `setDragImage` is required
		// to be run with `event.dataTransfer` as the "this" context
		return event.dataTransfer.setDragImage.bind(event.dataTransfer);
	}
	return null;
}

function hasHierarchyChanged({
	current,
	next
}: {
	current: DropTargetRecord[];
	next: DropTargetRecord[];
}): boolean {
	if (current.length !== next.length) {
		return true;
	}
	// not checking stickiness, data or dropEffect,
	// just whether the hierarchy has changed
<<<<<<< ours
	return current.some((record, index) => record.element !== next[index]?.element);
||||||| the original before
	for (let i = 0; i < current.length; i++) {
		if (current[i].element !== next[i].element) {
			return true;
		}
	}
	return false;
=======
	for (let i = 0; i < current.length; i++) {
		// @ts-expect-error - TS2532 - Value may be undefined.
		if (current[i].element !== next[i].element) {
			return true;
		}
	}
	return false;
>>>>>>> the original at 9f7dc9f
}

function start<DragType extends AllDragTypes>({
	view: sourceWindow,
	event,
	dragType,
	getDropTargetsOver,
	dispatchEvent
}: {
	/** The window the drag starts from, or enters when it comes from outside. */
	view: Window;
	event: DragEvent;
	dragType: DragType;
	getDropTargetsOver: DropTargetAPI<DragType>['getIsOver'];
	dispatchEvent: <EventName extends keyof EventPayloadMap<DragType>>(args: {
		eventName: EventName;
		payload: EventPayloadMap<DragType>[EventName];
	}) => void;
}): void {
	if (!canStart()) {
		return;
	}
	const initial: DragLocation = locateIn(
		sourceWindow,
		getStartLocation({
			event,
			dragType,
			getDropTargetsOver
		})
	);

	globalState.isActive = true;
	setSourceWindow(sourceWindow);

	type LocalState = {
		current: DragLocation;
	};

	const state: LocalState = {
		current: initial
	};
	let status: 'active' | 'ending' | 'ended' = 'active';

	// Setting initial drop effect for the drag
	setDropEffectOnEvent({ event, current: initial.dropTargets });

	const dispatch = makeDispatch<DragType>({
		source: dragType.payload,
		dispatchEvent,
		initial
	});

	function updateState(next: DragLocation) {
		// only looking at whether hierarchy has changed to determine whether something as 'changed'
		const hasChanged = hasHierarchyChanged({
			current: state.current.dropTargets,
			next: next.dropTargets
		});

		// Always updating the state to include latest data, dropEffect and stickiness
		// Only updating consumers if the hierarchy has changed in some way
		// Consumers can get the latest data by using `onDrag`
		state.current = next;

		if (hasChanged) {
			dispatch.dragUpdate({
				current: state.current
			});
		}
	}

	/** Whether the pointer is in `view`, as far as the events so far tell. */
	function isPointerIn(view: Window): boolean {
		return getWindowOfLocation(state.current) === view;
	}

	/**
	 * Forgets the windows that closed, which can end the drag, then says whether the drag is still
	 * followed in `view`: a window that closed can hear of it a little longer.
	 */
	function isFollowedIn(view: Window): boolean {
		forgetClosedWindows();
		return !hasEnded() && !view.closed;
	}

	function onUpdateEvent(view: Window, event: DragEvent) {
		const input: Input = getInput(event);

		// If we are over the honey pot, we need to get the element
		// that the user would have been over if not for the honey pot
		const target = isHoneyPotElement(event.target)
			? getElementFromPointWithoutHoneypot(view, { x: input.clientX, y: input.clientY })
			: event.target;

		const nextDropTargets = getDropTargetsOver({
			target,
			input,
			source: dragType.payload,
			// going to another window clears stickiness, as leaving the window does
			current: isPointerIn(view) ? state.current.dropTargets : []
		});

		if (nextDropTargets.length) {
			// 🩸 must call `event.preventDefault()` to allow a browser drop to occur
			event.preventDefault();
			setDropEffectOnEvent({ event, current: nextDropTargets });
		}

		updateState(locateIn(view, { dropTargets: nextDropTargets, input }));
	}

	function clearDropTargets() {
		updateState(
			locateIn(getWindowOfLocation(state.current), {
				dropTargets: [],
				input: state.current.input
			})
		);
	}

	/**
	 * Sends the last events and stops listening. The code that hears of them can close a window,
	 * which must not end the drag a second time. When that code throws, the drag stays active: the
	 * next event that shows it is over ends it.
	 */
	function end(sendLastEvents: () => void) {
		if (status !== 'active') {
			return;
		}
		status = 'ending';
		try {
			sendLastEvents();
			finish();
		} finally {
			if (!hasEnded()) {
				status = 'active';
			}
		}
	}

	function hasEnded(): boolean {
		return status === 'ended';
	}

	function cancel() {
		// The spec behaviour is that when a drag is cancelled, or when dropping on no drop targets,
		// a "dragleave" event is fired on the active drop target before a "dragend" event.
		// We are replicating that behaviour in `cancel` if there are any active drop targets to
		// ensure consistent behaviour.
		//
		// Note: When cancelling, or dropping on no drop targets, a "dragleave" event
		// will have already cleared the dropTargets to `[]` (as that particular "dragleave" has a `relatedTarget` of `null`)

		end(() => {
			if (state.current.dropTargets.length) {
				clearDropTargets();
			}

			dispatch.drop({
				current: state.current,
				updatedSourcePayload: null
			});
		});
	}

	function finish() {
		status = 'ended';
		globalState.isActive = false;
		setSourceWindow(null);
		unbindEvents();
		stopListeningToClose();
	}

	function onClose(view: Window) {
		if (status !== 'active') {
			return;
		}
		dispatch.closeWindow(view);

		// A drag from outside starts from no window, and ends when the pointer leaves the one it is in
		if (dragType.startedFrom === 'external') {
			if (isPointerIn(view)) {
				cancel();
			}
			return;
		}
		// The "dragend" of a drag is sent to the window it started from
		if (view === sourceWindow) {
			cancel();
			return;
		}
		if (isPointerIn(view)) {
			clearDropTargets();
		}
	}

	// The code that hears of an event can close a window at once, by removing its iframe: the others
	// hear of that event first.
	const stopListeningToClose = onWindowClose((view) => dispatch.afterEvents(() => onClose(view)));

	const unbindEvents = bindInEveryWindow((view) =>
		bindAll(
			view,
			[
				{
					// 👋 Note: we are repurposing the `dragover` event as our `drag` event
					// this is because firefox does not publish pointer coordinates during
					// a `drag` event, but does for every other type of drag event
					// `dragover` fires on all elements that are being dragged over
					// Because we are binding to `window` - our `dragover` is effectively the same as a `drag`
					// 🦊😤
					type: 'dragover',
					listener(event: DragEvent) {
						if (!isFollowedIn(view)) {
							return;
						}

						// We need to regularly calculate the drop targets in order to allow:
						//  - dynamic `canDrop()` checks
						//  - rapid updating `getData()` calls to attach data in response to user input (eg for edge detection)
						// Sadly we cannot schedule inspecting changes resulting from this event
						// we need to be able to conditionally cancel the event with `event.preventDefault()`
						// to enable the correct native drop experience.

						// 1. check to see if anything has changed
						onUpdateEvent(view, event);
						if (hasEnded()) {
							return;
						}

						// 2. let consumers know a move has occurred
						// This will include the latest 'input' values
						dispatch.drag({
							current: state.current
						});
					}
				},
				{
					type: 'dragenter',
					listener(event: DragEvent) {
						if (isFollowedIn(view)) {
							onUpdateEvent(view, event);
						}
					}
				},

				{
					type: 'dragleave',
					listener(event: DragEvent) {
						if (!isLeavingWindow({ view, dragLeave: event })) {
							return;
						}

						// The window the pointer went to can hear of it before the one it left
						if (!isPointerIn(view)) {
							return;
						}

						/**
						 * At this point we don't know if a drag is being cancelled,
						 * or if a drag is leaving the `window`.
						 *
						 * Both have:
						 *   1. "dragleave" (with `relatedTarget: null`)
						 *   2. "dragend" (a "dragend" can occur when outside the `window`)
						 *
						 * **Clearing drop targets**
						 *
						 * For either case we are clearing the the drop targets
						 *
						 * - cancelling: we clear drop targets in `"dragend"` anyway
						 * - leaving the `window`: we clear the drop targets (to clear stickiness)
						 *
						 * **Leaving the window and finishing the drag**
						 *
						 * _internal drags_
						 *
						 * - The drag continues when the user is outside the `window`
						 *   and can resume if the user drags back over the `window`,
						 *   or end when the user drops in an external `window`.
						 * - We will get a `"dragend"`, or we can listen for other
						 *   events to determine the drag is finished when the user re-enters the `window`).
						 *
						 * _external drags_
						 *
						 * - We conclude the drag operation.
						 * - We have no idea if the user will drag back over the `window`,
						 *   or if the drag ends elsewhere.
						 * - We will create a new drag if the user re-enters the `window`.
						 *
						 * **Not updating `input`**
						 *
						 * 🐛 Bug[Chrome] the final `"dragleave"` has default input values (eg `clientX == 0`)
						 * Workaround: intentionally not updating `input` in "dragleave"
						 * rather than the users current input values
						 * - [Conversation](https://twitter.com/alexandereardon/status/1642697633864241152)
						 * - [Bug](https://bugs.chromium.org/p/chromium/issues/detail?id=1429937)
						 **/

						clearDropTargets();

						if (dragType.startedFrom === 'external') {
							cancel();
						}
					}
				},
				{
					// A "drop" can only happen if the browser allowed the drop
					type: 'drop',
					listener(event: DragEvent) {
						if (!isFollowedIn(view)) {
							return;
						}

						// Capture the final input.
						// We are capturing the final `input` for the
						// most accurate honey pot experience
						state.current = locateIn(view, {
							dropTargets: state.current.dropTargets,
							input: getInput(event)
						});

						/** If there are no drop targets, then we will get
						 * a "drop" event if:
						 * - `preventUnhandled()` is being used
						 * - there is an unmanaged drop target (eg another library)
						 * In these cases, it's up to the consumer
						 * to handle the drop if it's not over one of our drop targets
						 * - `preventUnhandled()` will cancel the "drop"
						 * - unmanaged drop targets can handle the "drop" how they want to
						 * We won't call `event.preventDefault()` in this call path */

						if (!state.current.dropTargets.length) {
							cancel();
							return;
						}

						event.preventDefault();

						// applying the latest drop effect to the event
						setDropEffectOnEvent({ event, current: state.current.dropTargets });

						end(() =>
							dispatch.drop({
								current: state.current,
								// When dropping something native, we need to extract the latest
								// `.items` from the "drop" event as it is now accessible
								updatedSourcePayload:
									dragType.type === 'external' ? dragType.getDropPayload(event) : null
							})
						);
					}
				},
				{
					// "dragend" fires when on the drag source (eg a draggable element)
					// when the drag is finished.
					// "dragend" will fire after "drop" (if there was a successful drop)
					// "dragend" does not fire if the draggable source has been removed during the drag
					// or for external drag sources (eg files)

					// This "dragend" listener will not fire if there was a successful drop
					// as we will have already removed the event listener

					type: 'dragend',
					listener(event) {
						// In firefox, the position of the "dragend" event can
						// be a bit different to the last "dragover" event.
						// Updating the input so we can get the best possible
						// information for the honey pot.
						// The event's position is relative to the window the drag started from: it says
						// nothing of the pointer's when that one is in another window.
						if (isPointerIn(view)) {
							state.current = locateIn(view, {
								dropTargets: state.current.dropTargets,
								input: getInput(event)
							});
						}
						cancel();
					}
				},
				...getBindingsForBrokenDrags({
					onDragEnd: cancel
				})
			],
			// Once we have started a managed drag operation it is important that we see / own all drag events
			// We got one adoption bug pop up where some code was stopping (`event.stopPropagation()`)
			// all "drop" events in the bubble phase on the `document.body`.
			// This meant that we never saw the "drop" event.
			{ capture: true }
		)
	);

	dispatch.start({
		nativeSetDragImage: getNativeSetDragImage(event)
	});
}

function setDropEffectOnEvent({
	event,
	current
}: {
	event: DragEvent;
	current: DropTargetRecord[];
}) {
	// setting the `dropEffect` to be the innerMost drop targets dropEffect
	const innerMost = current[0]?.dropEffect;
	if (innerMost != null && event.dataTransfer) {
		event.dataTransfer.dropEffect = innerMost;
	}
}

function getStartLocation<DragType extends AllDragTypes>({
	event,
	dragType,
	getDropTargetsOver
}: {
	event: DragEvent;
	dragType: DragType;
	getDropTargetsOver: DropTargetAPI<DragType>['getIsOver'];
}): DragLocation {
	const input: Input = getInput(event);

	// When dragging from outside of the browser,
	// the drag is not being sourced from any local drop targets
	if (dragType.startedFrom === 'external') {
		return {
			input,
			dropTargets: []
		};
	}

	const dropTargets: DropTargetRecord[] = getDropTargetsOver({
		input,
		source: dragType.payload,
		target: event.target,
		current: []
	});
	return {
		input,
		dropTargets
	};
}

export const lifecycle: {
	canStart: typeof canStart;
	start: typeof start;
} = {
	canStart,
	start
};
