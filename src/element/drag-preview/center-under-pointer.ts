/**
 * A drag preview centered under the pointer.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { GetOffsetFn } from './get-offset.ts';

/** Places the drag preview with its center under the pointer. */
export const centerUnderPointer: GetOffsetFn = function centerUnderPointer({ container }) {
	const rect = container.getBoundingClientRect();
	return { x: rect.width / 2, y: rect.height / 2 };
};
