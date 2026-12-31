/**
 * Unit tests of the live region: announcing a message.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { screen } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { announceDelay } from '../../../src/live-region/announce-delay.ts';
import * as liveRegion from '../../../src/live-region/index.ts';

vi.useFakeTimers();

describe('announce', () => {
	beforeEach(() => {
		liveRegion.cleanup();
	});

	it('should create a live region', () => {
		liveRegion.announce('a message');
		expect(screen.queryByRole('status')).not.toBeNull();
	});

	it('should place the message inside of the live region after the announceDelay', () => {
		const msg = 'a message';
		liveRegion.announce(msg);
		const node = screen.getByRole('status');
		expect(node.textContent).toBe('');
		vi.advanceTimersByTime(announceDelay);
		expect(node.textContent).toBe(msg);
	});

	it('should reuse an existing live region', () => {
		liveRegion.announce('');
		const node = screen.getByRole('status');

		const msg1 = 'message #1';
		liveRegion.announce(msg1);
		vi.runOnlyPendingTimers();
		expect(node.textContent).toBe(msg1);

		const msg2 = 'message #2';
		liveRegion.announce(msg2);
		vi.runOnlyPendingTimers();
		expect(node.textContent).toBe(msg2);
	});

	it('should not create more than one node at a time', () => {
		liveRegion.announce('one message');
		liveRegion.announce('two message');
		liveRegion.announce('red message');
		liveRegion.announce('blue message');

		expect(screen.getAllByRole('status')).toHaveLength(1);
	});

	// We might want to change this in the future, but this is capturing existing behavior
	it('should use the latest message', () => {
		liveRegion.announce('first');
		liveRegion.announce('second');

		vi.advanceTimersByTime(announceDelay);
		expect(screen.getByRole('status').textContent).toBe('second');
	});

	// We might want to change this in the future, but this is capturing existing behavior
	it('should clear pending messages, but still wait the full announceDelay', () => {
		liveRegion.announce('first');

		setTimeout(() => {
			liveRegion.announce('second');
		}, announceDelay / 2);

		const node = screen.getByRole('status');

		vi.advanceTimersByTime(announceDelay);
		// The queued first message was cleared by the second before it was shown,
		// and there has not been a full `announceDelay` since the second message was queued
		expect(node.textContent).toBe('');

		// Advancing by the delay we used to queue the second message
		vi.advanceTimersByTime(announceDelay / 2);
		// Now there has been a complete `announceDelay` since the second message was queued
		expect(node.textContent).toBe('second');
	});
});
