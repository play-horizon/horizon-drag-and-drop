/**
 * Which side of its axis each edge is on.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { Edge, Side } from '../types.ts';

export const mainAxisSideLookup: { [Key in Edge]: Side } = {
	top: 'start',
	right: 'end',
	bottom: 'end',
	left: 'start'
};
