/**
 * The adapter of dragged text selections.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { bind } from 'bind-event-listener';

import {
	type AdapterAPI,
	type CleanupFn,
	type DropTargetArgs,
	type MonitorArgs,
	type TextSelectionDragPayload,
	type TextSelectionDragType
} from '../types.ts';
import { makeAdapter } from '../drag/make-adapter.ts';
import { warnAboutMissingDataTransfer } from '../drag/warn-about-missing-data-transfer.ts';
import { combine } from '../combine.ts';
import { HTMLMediaType } from '../media-types/html-media-type.ts';
import { textMediaType } from '../media-types/text-media-type.ts';
import { elementAdapterNativeDataKey } from '../element/native-data-key.ts';
import { bindInEveryWindow } from '../windows/tracked-windows.ts';
import { findTextNode } from './find-text-node.ts';
import { makeHoneyPotFix } from '../honey-pot/make-honey-pot-fix.ts';

const honeyPotFix = makeHoneyPotFix();

const adapter: {
	registerUsage: () => CleanupFn;
	dropTarget: (args: DropTargetArgs<TextSelectionDragType>) => CleanupFn;
	monitor: (args: MonitorArgs<TextSelectionDragType>) => CleanupFn;
} = makeAdapter<TextSelectionDragType>({
	typeKey: 'text-selection',
	// for text selection, we will usually be making a copy of the text
	defaultDropEffect: 'copy',
	mount(api: AdapterAPI<TextSelectionDragType>): CleanupFn {
		// Binding to the `window` so that the element adapter has a
		// chance to get in first on the `document`.
		// We are giving preference to the element adapter.
		return combine(
			honeyPotFix.bindEvents(),
			bindInEveryWindow((view) =>
				bind(view, {
					type: 'dragstart',
					listener(event: DragEvent) {
						// If the "dragstart" event is cancelled, then a drag won't start
						// There will be no further drag operation events (eg no "dragend" event)
						if (event.defaultPrevented) {
							return;
						}

						// Something has gone wrong with our drag event
						if (!event.dataTransfer) {
							warnAboutMissingDataTransfer();
							return;
						}

						// Drag is being handled by the element adapter
						if (event.dataTransfer.types.includes(elementAdapterNativeDataKey)) {
							return;
						}

						// Something else is handling this drag
						if (!api.canStart(event)) {
							return;
						}

						// no text being dragged
						if (!event.dataTransfer.types.includes(textMediaType)) {
							return;
						}

						const target: Text | null = findTextNode(event);

						// could not find `Text` node that is being dragged from
						if (!target) {
							return;
						}

						const payload: TextSelectionDragPayload = {
							// The `Text` node that is the `target` is the `Text` node
							// that the user started the drag from.
							// The full text being dragged can be looked up from the `dataTransfer`.
							target,
							plain: event.dataTransfer.getData(textMediaType),
							HTML: event.dataTransfer.getData(HTMLMediaType)
						};

						api.start({
							view,
							event,
							dragType: {
								type: 'text-selection',
								startedFrom: 'internal',
								payload
							}
						});
					}
				})
			)
		);
	},
	onPostDispatch: honeyPotFix.getOnPostDispatch()
});

(function register() {
	// server side rendering check
	if (typeof window === 'undefined') {
		return;
	}
	adapter.registerUsage();
})();

export { adapter };
