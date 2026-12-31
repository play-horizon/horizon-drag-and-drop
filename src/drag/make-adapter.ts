/**
 * Builds an adapter, which gives one kind of drag (elements, external, text) its drop targets and
 * monitors.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import {
	type AdapterAPI,
	type AllDragTypes,
	type CleanupFn,
	type DropTargetAllowedDropEffect,
	type DropTargetArgs,
	type EventPayloadMap,
	type MonitorArgs
} from '../types.ts';
import { lifecycle } from './lifecycle-manager.ts';
import { register } from './usage-ledger.ts';
import { makeDropTarget } from './make-drop-target.ts';
import { makeMonitor } from './make-monitor.ts';

export function makeAdapter<DragType extends AllDragTypes>({
	typeKey,
	mount,
	dispatchEventToSource,
	onPostDispatch,
	defaultDropEffect
}: {
	typeKey: DragType['type'];
	mount: (api: AdapterAPI<DragType>) => CleanupFn;
	defaultDropEffect: DropTargetAllowedDropEffect;
	dispatchEventToSource?: <EventName extends keyof EventPayloadMap<DragType>>(args: {
		eventName: EventName;
		payload: EventPayloadMap<DragType>[EventName];
	}) => void;
	onPostDispatch?: <EventName extends keyof EventPayloadMap<DragType>>(args: {
		eventName: EventName;
		payload: EventPayloadMap<DragType>[EventName];
	}) => void;
}): {
	registerUsage: () => CleanupFn;
	dropTarget: (args: DropTargetArgs<DragType>) => CleanupFn;
	monitor: (args: MonitorArgs<DragType>) => CleanupFn;
} {
	const monitorAPI = makeMonitor<DragType>();
	const dropTargetAPI = makeDropTarget({
		typeKey,
		defaultDropEffect
	});

	function dispatchEvent<EventName extends keyof EventPayloadMap<DragType>>(args: {
		eventName: EventName;
		payload: EventPayloadMap<DragType>[EventName];
	}) {
		// 1. forward the event to source
		dispatchEventToSource?.(args);

		// 2. forward the event to relevant dropTargets
		dropTargetAPI.dispatchEvent(args);

		// 3. forward event to monitors
		monitorAPI.dispatchEvent(args);

		// 4. post consumer dispatch (used for honey pot fix)
		onPostDispatch?.(args);
	}

	function start({
		view,
		event,
		dragType
	}: {
		view: Window;
		event: DragEvent;
		dragType: DragType;
	}) {
		lifecycle.start({
			view,
			event,
			dragType,
			getDropTargetsOver: dropTargetAPI.getIsOver,
			dispatchEvent
		});
	}

	function registerUsage(): CleanupFn {
		function mountAdapter(): CleanupFn {
			const api: AdapterAPI<DragType> = {
				canStart: lifecycle.canStart,
				start
			};
			return mount(api);
		}

		return register({ typeKey, mount: mountAdapter });
	}

	return {
		registerUsage,
		dropTarget: dropTargetAPI.dropTargetForConsumers,
		monitor: monitorAPI.monitorForConsumers
	};
}
