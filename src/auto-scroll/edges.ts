/**
 * The four edges of an element, and the axis each one scrolls on.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { Axis, Edge } from './types.ts';

export const edges: Edge[] = ['top', 'right', 'bottom', 'left'];

export const edgeAxisLookup: Record<Edge, Axis> = {
	top: 'vertical',
	right: 'horizontal',
	bottom: 'vertical',
	left: 'horizontal'
};
