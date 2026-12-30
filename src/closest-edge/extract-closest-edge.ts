/**
 * Reads the closest edge out of a drop target's data.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { uniqueKey } from './unique-key.ts';
import type { Edge } from './edge.ts';

/**
 * Returns the value added by `attachClosestEdge()` to the `userData` object. It will return `null` if there is no value.
 */
export function extractClosestEdge(userData: Record<string | symbol, unknown>): Edge | null {
	return (userData[uniqueKey] as Edge) ?? null;
}
