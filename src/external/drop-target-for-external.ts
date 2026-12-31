/**
 * The drop targets of the external adapter.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { type CleanupFn } from '../types.ts';
import { adapter } from './adapter.ts';
import type { StripEventsForDropTargets } from './events.ts';

/** Makes an element a place where files, text and links dragged from outside the page can be dropped. */
export function dropTargetForExternal(
	args: StripEventsForDropTargets<Parameters<typeof adapter.dropTarget>[0]>
): CleanupFn {
	// not removing unused events, just leaning on the type system
	return adapter.dropTarget(args);
}
