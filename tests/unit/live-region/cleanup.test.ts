/**
 * Unit tests of the live region: removing it.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { screen } from '@testing-library/dom';
import { describe, expect, it, vi } from 'vitest';

import * as liveRegion from '../../../src/live-region/index.ts';

vi.useFakeTimers();

describe('cleanup', () => {
	it('should do nothing if a node does not exist', () => {
		const snapshot = document.documentElement.outerHTML;
		liveRegion.cleanup();
		expect(document.documentElement.outerHTML).toEqual(snapshot);
	});

	it('should remove the live region node if it exists', () => {
		liveRegion.announce('a message');
		liveRegion.cleanup();
		expect(screen.queryByRole('status')).toBeNull();
	});

	// We might want to change this in the future, but this is capturing existing behavior
	it('should clear any pending messages', () => {
		liveRegion.announce('one message');
		liveRegion.cleanup();

		// The pending message is never announced
		expect(vi.getTimerCount()).toBe(0);
		expect(screen.queryByRole('status')).toBeNull();
		expect(screen.queryByText('one message')).toBeNull();
	});
});
