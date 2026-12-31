/**
 * Animation frames a test runs itself: `requestAnimationFrame` only stores its callbacks, and
 * `nextAnimationFrame()` calls them. Each window has its own, as in a browser. A test that needs a
 * clock too uses vitest's fake timers, which take the place of both functions.
 * @module
 */
const waiting = new Map<Window, Map<number, FrameRequestCallback>>();
let lastId = 0;
let now = 0;

/** Puts the stored frames in the place of a window's own. */
export function installAnimationFrames(view: Window = window): void {
	const callbacks = new Map<number, FrameRequestCallback>();
	waiting.set(view, callbacks);
	view.requestAnimationFrame = (callback) => {
		lastId++;
		callbacks.set(lastId, callback);
		return lastId;
	};
	view.cancelAnimationFrame = (id) => {
		callbacks.delete(id);
	};
}

/** Runs the callbacks stored so far, `duration` milliseconds after the frame before. */
export function nextAnimationFrame(view: Window = window, duration = 1000 / 60): void {
	const callbacks = waiting.get(view);
	const inThisFrame = Array.from(callbacks?.values() ?? []);
	callbacks?.clear();
	now += duration;
	for (const callback of inThisFrame) {
		callback(now);
	}
}

/** Runs frames until no callback is stored. */
export function runAnimationFrames(view: Window = window): void {
	while (waiting.get(view)?.size) {
		nextAnimationFrame(view);
	}
}
