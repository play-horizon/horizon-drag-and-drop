/**
 * Runs before each unit test file: the parts of the browser that jsdom lacks and the library uses
 * (drag events, the elements at a point), and animation frames run by the tests.
 * @module
 */
import './polyfills/drag-event.ts';
import { installAnimationFrames } from './animation-frames.ts';

// The server-side test runs without a page.
if (typeof window !== 'undefined') {
	installAnimationFrames();
	document.elementFromPoint = () => null;
	document.elementsFromPoint = () => [];
}
