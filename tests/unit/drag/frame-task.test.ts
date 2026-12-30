/**
 * Unit tests of the function that waits for an animation frame.
 * @module
 */
import { expect, it, vi } from 'vitest';
import { makeFrameTask } from '../../../src/drag/frame-task.ts';
import { nextAnimationFrame } from '../animation-frames.ts';
import { openWindow } from '../windows/harness.ts';

it('should go on working after a window refused to cancel a frame', () => {
	const second = openWindow();
	const task = makeFrameTask();
	const run = vi.fn();
	task.schedule(second.view, vi.fn());
	second.view.cancelAnimationFrame = () => {
		throw new Error('blocked');
	};

	expect(() => task.cancel()).toThrow('blocked');
	task.schedule(window, run);
	nextAnimationFrame();

	expect(run).toHaveBeenCalledTimes(1);
	second.close();
});
