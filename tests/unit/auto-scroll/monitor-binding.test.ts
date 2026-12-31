/**
 * Unit tests of automatic scrolling: monitor binding.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { beforeEach, expect, it, vi } from 'vitest';

import type * as adapter from '../../../src/element/adapter.ts';

const monitorForElements = vi.fn(() => () => {});

beforeEach(() => {
	vi.resetModules();
	monitorForElements.mockClear();
	vi.doMock('../../../src/element/adapter.ts', async (importOriginal) => ({
		...(await importOriginal<typeof adapter>()),
		monitorForElements
	}));
});

function makeScrollContainer(): HTMLElement {
	const element = document.createElement('div');
	element.style.overflow = 'auto';
	return element;
}

it('should not bind another monitor for each registration', async () => {
	const { autoScrollForElements } =
		await import('../../../src/auto-scroll/over-element/for-elements.ts');
	expect(monitorForElements).toHaveBeenCalledTimes(1);

	autoScrollForElements({ element: makeScrollContainer() });
	autoScrollForElements({ element: makeScrollContainer() });
	expect(monitorForElements).toHaveBeenCalledTimes(1);
});

it('should share a monitor binding between standard and overflow scrolling', async () => {
	await import('../../../src/auto-scroll/over-element/for-elements.ts');
	expect(monitorForElements).toHaveBeenCalledTimes(1);

	await import('../../../src/auto-scroll/overflow/for-elements.ts');
	expect(monitorForElements).toHaveBeenCalledTimes(1);
});
