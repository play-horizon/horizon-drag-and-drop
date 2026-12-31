/**
 * Whether the browser is Firefox.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { once } from '../once.ts';

// using `cache` as our `isFirefox()` result will not change in a browser

/**
 * Returns `true` if a `Firefox` browser
 * */
export const isFirefox: (this: unknown) => boolean = once(function isFirefox(): boolean {
	if (process.env.NODE_ENV === 'test' || process.env.NODE_ENV === 'testing') {
		return false;
	}

	return navigator.userAgent.includes('Firefox');
});
