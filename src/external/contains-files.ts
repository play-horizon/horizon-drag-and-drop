/**
 * Whether a drag holds files.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { ContainsSource } from './source.ts';

/** Whether files are dragged. */
export function containsFiles({ source }: ContainsSource): boolean {
	return source.types.includes('Files');
}
