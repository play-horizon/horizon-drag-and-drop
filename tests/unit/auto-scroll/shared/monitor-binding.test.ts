/**
 * Unit tests of auto-scroll: monitor binding.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { beforeEach, expect, it, vi } from 'vitest';
import { combine } from '../../../../src/combine.ts';
import { monitorForElements } from '../../../../src/element/adapter.ts';
import { reset, setupNestedScrollContainers } from '../harness.ts';

vi.mock('../../../../src/element/adapter.ts');

// The clock has to move with the frames: the library keeps track of when a drop target is entered.
vi.useFakeTimers();

beforeEach(reset);

it('should share a single monitor binding between every auto scroller', async () => {
	const [_, parent, grandParent] = setupNestedScrollContainers([
		{ width: 10000, height: 10000 },
		{ width: 5000, height: 5000 },
		{ width: 2000, height: 2000 }
	]);
	expect(monitorForElements).not.toHaveBeenCalled();

	// the first import binds the monitor
	const { autoScrollForElements } = await import('../../../../src/auto-scroll/element.ts');
	expect(monitorForElements).toHaveBeenCalledTimes(1);

	// the overflow scroller uses the same one
	const { unsafeOverflowAutoScrollForElements } =
		await import('../../../../src/auto-scroll/unsafe-overflow/element.ts');
	expect(monitorForElements).toHaveBeenCalledTimes(1);

	// registering binds nothing more
	const unbind = combine(
		autoScrollForElements({ element: grandParent }),
		autoScrollForElements({ element: parent }),
		unsafeOverflowAutoScrollForElements({ element: parent, getOverflow: () => ({}) })
	);
	expect(monitorForElements).toHaveBeenCalledTimes(1);

	unbind();
});
