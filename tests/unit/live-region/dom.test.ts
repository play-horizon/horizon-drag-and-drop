/**
 * Unit tests of the live region: its element.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { screen } from '@testing-library/dom';
import { beforeEach, describe, expect, it } from 'vitest';

import * as liveRegion from '../../../src/live-region/index.ts';

describe('DOM node', () => {
	beforeEach(() => {
		liveRegion.cleanup();
	});

	it('should have role="status"', () => {
		liveRegion.announce('a message');
		expect(screen.queryByRole('status')).not.toBeNull();
	});
});
