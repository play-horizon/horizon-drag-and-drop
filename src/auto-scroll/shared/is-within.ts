/**
 * Whether a point is in a rectangle.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { Position } from '../../types.ts';

export function isWithin({
	client,
	clientRect
}: {
	client: Position;
	clientRect: DOMRect;
}): boolean {
	return (
		// is within horizontal bounds
		client.x >= clientRect.x &&
		client.x <= clientRect.x + clientRect.width &&
		// is within vertical bounds
		client.y >= clientRect.y &&
		client.y <= clientRect.y + clientRect.height
	);
}
