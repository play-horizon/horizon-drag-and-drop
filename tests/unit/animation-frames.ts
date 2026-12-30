/**
 * Animation frames a test runs itself: `requestAnimationFrame` only stores its callbacks, and
 * `nextAnimationFrame()` calls them. A test that needs a clock too uses vitest's fake timers,
 * which take the place of both functions.
 * @module
 */
let waiting = new Map<number, FrameRequestCallback>();
let lastId = 0;
let now = 0;

/** Puts the stored frames in the place of a window's own. */
export function installAnimationFrames(own: Window = window): void {
	own.requestAnimationFrame = (callback) => {
		lastId++;
		waiting.set(lastId, callback);
		return lastId;
	};
	own.cancelAnimationFrame = (id) => {
		waiting.delete(id);
	};
}

/** Runs the callbacks stored so far. */
export function nextAnimationFrame(): void {
	const callbacks = waiting;
	waiting = new Map();
	now += 1000 / 60;
	for (const callback of callbacks.values()) {
		callback(now);
	}
}

/** Runs frames until no callback is stored. */
export function runAnimationFrames(): void {
	while (waiting.size > 0) {
		nextAnimationFrame();
	}
}
