/**
 * Runs before each unit test file: the parts of the browser that jsdom lacks and the library uses
 * (drag events, the elements at a point, scrolling and the size of the page), and animation frames
 * run by the tests.
 * @module
 */
import './polyfills/drag-event.ts';
import { installAnimationFrames } from './animation-frames.ts';

/** Scrolls in the next task and says so, as browsers do, within what there is to scroll. */
function scrollBy(this: Element, options?: ScrollToOptions | number): void {
	const { left = 0, top = 0 } = typeof options === 'object' ? options : {};
	setTimeout(() => {
		const maxLeft = Math.max(this.scrollWidth - this.clientWidth, 0);
		const maxTop = Math.max(this.scrollHeight - this.clientHeight, 0);
		this.scrollLeft = Math.min(Math.max(this.scrollLeft + left, 0), maxLeft);
		this.scrollTop = Math.min(Math.max(this.scrollTop + top, 0), maxTop);

		const isPage = this === this.ownerDocument.documentElement;
		(isPage ? this.ownerDocument : this).dispatchEvent(new Event('scroll', { bubbles: isPage }));
	});
}

// The server-side test runs without a page.
if (typeof window !== 'undefined') {
	installAnimationFrames();
	document.elementFromPoint = () => null;
	document.elementsFromPoint = () => [];
	Element.prototype.scrollBy = scrollBy;
	Object.defineProperties(document.documentElement, {
		clientWidth: { value: window.innerWidth, configurable: true },
		clientHeight: { value: window.innerHeight, configurable: true }
	});
}
