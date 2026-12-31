/**
 * Whether a drag holds HTML.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { HTMLMediaType } from '../media-types/html-media-type.ts';
import { type ContainsSource } from './source.ts';

/** Whether HTML is dragged. */
export function containsHTML({ source }: ContainsSource): boolean {
	return source.types.includes(HTMLMediaType);
}
