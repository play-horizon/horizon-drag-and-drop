/**
 * `combine`: one cleanup function out of several.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { CleanupFn } from './types.ts';

/** Create a new combined function that will call all the provided functions */
export function combine(...fns: CleanupFn[]): CleanupFn {
	return function cleanup() {
		fns.forEach((fn) => fn());
	};
}
