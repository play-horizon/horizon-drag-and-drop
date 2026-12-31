/**
 * `reorder`: moves an item of a list.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
/**
 * A function that will reorder an array (`list`).
 * `reorder` returns a new array with reordered items and does not
 *  modify the original array. The items in the array are also not modified.
 */
export function reorder<Value>({
	list,
	startIndex,
	finishIndex
}: {
	list: Value[];
	startIndex: number;
	finishIndex: number;
}): Value[] {
	if (startIndex === -1 || finishIndex === -1) {
		// Making this function consistently return a new array reference.
		// This is consistent with .toSorted() which always returns a new array
		// even when it does not do anything
		return Array.from(list);
	}

	const result = Array.from(list);
<<<<<<< ours
	const removed = result.splice(startIndex, 1);
	result.splice(finishIndex, 0, ...removed);
||||||| the original before
	const [removed] = result.splice(startIndex, 1);
	// @ts-expect-error - TS2345 - Value may be undefined.
	result.splice(finishIndex, 0, removed);
=======
	const [removed] = result.splice(startIndex, 1);
	// @ts-expect-error - TS2345 - Value may be undefined.
	result.splice(finishIndex, 0, removed);
>>>>>>> the original at 9f7dc9f

	return result;
}
