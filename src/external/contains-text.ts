/**
 * Whether a drag holds plain text.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { textMediaType } from '../media-types/text-media-type.ts';
import { type ContainsSource } from './source.ts';

/** Whether plain text is dragged. */
export function containsText({ source }: ContainsSource): boolean {
	return source.types.includes(textMediaType);
}
