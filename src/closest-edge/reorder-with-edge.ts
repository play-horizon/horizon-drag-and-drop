/**
 * Reorders a list from the closest edge.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { reorder } from '../reorder.ts';

import { getReorderDestinationIndex } from './get-reorder-destination-index.ts';
import type { Edge } from './edge.ts';

/**
 * A new list with the item at `startIndex` moved to the closest edge of the item at
 * `indexOfTarget`. The list given isn't changed.
 */
export function reorderWithEdge<Value>({
	list,
	startIndex,
	closestEdgeOfTarget,
	indexOfTarget,
	axis
}: {
	list: Value[];
	closestEdgeOfTarget: Edge | null;
	startIndex: number;
	indexOfTarget: number;
	axis: 'vertical' | 'horizontal';
}): Value[] {
	return reorder({
		list,
		startIndex,
		finishIndex: getReorderDestinationIndex({
			closestEdgeOfTarget,
			startIndex,
			indexOfTarget,
			axis
		})
	});
}
