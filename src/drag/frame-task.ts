/**
 * A function run in the next animation frame, which can be replaced, run early or dropped.
 * @module
 */
/** A task waiting for the next animation frame. */
export type FrameTask = {
	/**
	 * Runs `run` in the next frame of `view`, in place of the function already waiting, if any. A
	 * window that is hidden or closed has no frames, so `view` is the one the pointer is in.
	 */
	schedule: (view: Window, run: () => void) => void;
	/** Runs the waiting function now, if there is one. */
	flush: () => void;
	/** Drops the waiting function. */
	cancel: () => void;
	/** Whether a function waits for a frame of `view`. */
	isWaitingIn: (view: Window) => boolean;
};

export function makeFrameTask(): FrameTask {
	let waiting: { view: Window; frameId: number; run: () => void } | null = null;

	function take(): (() => void) | null {
		const run = waiting?.run ?? null;
		waiting = null;
		return run;
	}

	function cancel() {
		const task = waiting;
		waiting = null;
		task?.view.cancelAnimationFrame(task.frameId);
	}

	return {
		schedule(view, run) {
			if (waiting?.view === view) {
				waiting.run = run;
				return;
			}
			cancel();
			waiting = { view, frameId: view.requestAnimationFrame(() => take()?.()), run };
		},
		flush() {
			const run = waiting?.run;
			cancel();
			run?.();
		},
		cancel,
		isWaitingIn: (view) => waiting?.view === view
	};
}
