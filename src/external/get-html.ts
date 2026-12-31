/**
 * The HTML of a drag.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { HTMLMediaType } from '../media-types/html-media-type.ts';
import { type ContainsSource } from './source.ts';

/** The HTML that a user is dragging, `null` when there is none. */
export function getHTML({ source }: ContainsSource): string | null {
	return source.getStringData(HTMLMediaType);
}
