/**
 * The `horizon-drag-and-drop/external` entry point: files, text and links dragged from outside the
 * page.
 * @module
 */
export { containsFiles } from './contains-files.ts';
export { containsHTML } from './contains-html.ts';
export { containsText } from './contains-text.ts';
export { containsURLs } from './contains-urls.ts';
export { dropTargetForExternal } from './drop-target-for-external.ts';
export type {
	ExternalDropTargetEventBasePayload,
	ExternalDropTargetEventPayloadMap,
	ExternalDropTargetGetFeedbackArgs,
	ExternalEventBasePayload,
	ExternalEventPayloadMap,
	ExternalMonitorGetFeedbackArgs
} from './events.ts';
export { getFiles } from './get-files.ts';
export { getHTML } from './get-html.ts';
export { getText } from './get-text.ts';
export { getURLs } from './get-urls.ts';
export { monitorForExternal } from './monitor-for-external.ts';
export { some } from './some.ts';
export type { ExternalDragPayload, NativeMediaType } from '../types.ts';
