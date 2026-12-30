/**
 * The plain text of a drag.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { textMediaType } from '../media-types/text-media-type.ts';
import type { ContainsSource } from './source.ts';

/** The plain text that a user is dragging, `null` when there is none. */
export function getText({ source }: ContainsSource): string | null {
	return source.getStringData(textMediaType);
}
