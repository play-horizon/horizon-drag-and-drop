/**
 * A function run in the next animation frame, which can be replaced, run early or dropped.
 * @module
 */
/** A task waiting for the next animation frame. */
export type FrameTask = {
	/** Runs `run` in the next frame, in place of the function already waiting for it, if any. */
	schedule: (run: () => void) => void;
	/** Runs the waiting function now, if there is one. */
	flush: () => void;
	/** Drops the waiting function. */
	cancel: () => void;
};

export function makeFrameTask(): FrameTask {
	let waiting: { frameId: number; run: () => void } | null = null;

	function take(): (() => void) | null {
		const run = waiting?.run ?? null;
		waiting = null;
		return run;
	}

	function cancel() {
		if (waiting) {
			cancelAnimationFrame(waiting.frameId);
			waiting = null;
		}
	}

	return {
		schedule(run) {
			if (waiting) {
				waiting.run = run;
				return;
			}
			waiting = { frameId: requestAnimationFrame(() => take()?.()), run };
		},
		flush() {
			const run = waiting?.run;
			cancel();
			run?.();
		},
		cancel
	};
}
