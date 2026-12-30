/**
 * Whether the browser is Safari on iOS.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { once } from '../once.ts';
import { isSafari } from './is-safari.ts';

// Using `once` as the value won't change in a browser

/**
 * **Notes**
 *
 * All browsers on iOS (Safari, Chrome, Firefox) use the same rendering engine (Safari / Webkit).
 *
 * → https://developer.apple.com/app-store/review/guidelines/ (see 2.5.6)
 *
 * There is some ongoing change in this space, and we might see some new browser
 * engines soon on iOS (at least in Europe)
 *
 * → https://developer.apple.com/support/alternative-browser-engines/
 **/

/**
 * Returns `true` if browser is Safari (WebKit) on iOS.
 */
export const isSafariOnIOS: (this: unknown) => boolean = once(function isSafariOnIOS(): boolean {
	if (process.env.NODE_ENV === 'test' || process.env.NODE_ENV === 'testing') {
		return false;
	}

	return isSafari() && 'ontouchend' in document;
});
