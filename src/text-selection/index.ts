/**
 * The `horizon-drag-and-drop/text-selection` entry point: text selected in the page and dragged.
 * @module
 */
export { dropTargetForTextSelection } from './drop-target-for-text-selection.ts';
export type {
	TextSelectionDropTargetEventBasePayload,
	TextSelectionDropTargetEventPayloadMap,
	TextSelectionDropTargetGetFeedbackArgs,
	TextSelectionEventBasePayload,
	TextSelectionEventPayloadMap,
	TextSelectionMonitorGetFeedbackArgs
} from './events.ts';
export { monitorForTextSelection } from './monitor-for-text-selection.ts';
export type { TextSelectionDragPayload } from '../types.ts';
