/**
 * The monitors of the external adapter.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { type CleanupFn } from '../types.ts';
import { adapter } from './adapter.ts';
import type { StripEventsForMonitors } from './events.ts';

/** Listens to the drags that come from outside the page. */
export function monitorForExternal(
	args: StripEventsForMonitors<Parameters<typeof adapter.monitor>[0]>
): CleanupFn {
	// not removing unused events, just leaning on the type system
	return adapter.monitor(args);
}
