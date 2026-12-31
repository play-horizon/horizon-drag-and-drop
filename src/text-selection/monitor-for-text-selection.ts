/**
 * The monitors of the text selection adapter.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { CleanupFn } from '../types.ts';
import { adapter } from './adapter.ts';
import type { StripPreviewEvent } from './events.ts';

/** Listens to the drags of text selected in the page. */
export function monitorForTextSelection(
	args: StripPreviewEvent<Parameters<typeof adapter.monitor>[0]>
): CleanupFn {
	// note: not removing `onGenerateDragPreview`; just leaning on the type system
	return adapter.monitor(args);
}
