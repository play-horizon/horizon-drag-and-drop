/**
 * Whether a drag holds links.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { URLMediaType } from '../media-types/url-media-type.ts';
import { type ContainsSource } from './source.ts';
import { firefoxURLType } from './firefox-url-type.ts';

/** Whether links are dragged. */
export function containsURLs({ source }: ContainsSource): boolean {
	return source.types.includes(URLMediaType) || source.types.includes(firefoxURLType);
}
