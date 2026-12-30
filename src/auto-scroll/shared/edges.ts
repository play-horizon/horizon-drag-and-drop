/**
 * The edges, and the axis each scrolls along.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { Axis, Edge } from '../types.ts';

export const edges: Edge[] = ['top', 'right', 'bottom', 'left'];

export const edgeAxisLookup: Record<Edge, Axis> = {
	top: 'vertical',
	right: 'horizontal',
	bottom: 'vertical',
	left: 'horizontal'
};
