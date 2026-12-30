/**
 * Writes several links as the data of a drag.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
/**
 * Helps to add multiple URLs for external consumption
 *
 * @example
 *
 * ```ts
 * // 🤩 with `formatURLsForExternal`
 * draggable({
 *   element,
 *   getInitialDataForExternal() {
 *     return {
 *       'text/uri-list': formatURLsForExternal([
 *         'https://example.com/',
 *         'https://domevents.dev/',
 *       ]),
 *     };
 *   },
 * });
 *
 * // 🤮 without the `formatURLsForExternal()`
 * draggable({
 *   element,
 *   getInitialDataForExternal() {
 *     return {
 *       'text/uri-list': 'https://example.com/\r\nhttps://domevents.dev/',
 *     };
 *   },
 * });
 * ```
 */
export function formatURLsForExternal(urls: string[]): string {
	return urls.join('\r\n');
}
