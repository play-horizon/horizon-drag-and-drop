/**
 * The drop targets of the text selection adapter.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { CleanupFn } from '../types.ts';
import { adapter } from './adapter.ts';
import type { StripPreviewEvent } from './events.ts';

/** Makes an element a place where text selected in the page can be dropped. */
export function dropTargetForTextSelection(
	args: StripPreviewEvent<Parameters<typeof adapter.dropTarget>[0]>
): CleanupFn {
	// note: not removing `onGenerateDragPreview`; just leaning on the type system
	return adapter.dropTarget(args);
}
