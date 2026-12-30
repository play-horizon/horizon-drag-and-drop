/**
 * Whether the browser runs on Android, and the text Android needs in a drag to start it.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { once } from '../once.ts';

// Using `once` as the value won't change in a browser

export const isAndroid: (this: unknown) => boolean = once(function isAndroid(): boolean {
	return navigator.userAgent.toLocaleLowerCase().includes('android');
});

export const androidFallbackText = 'horizon-drag-and-drop:android-fallback';
