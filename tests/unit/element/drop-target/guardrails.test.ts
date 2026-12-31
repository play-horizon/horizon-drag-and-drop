/**
 * Unit tests of elements: guardrails.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, beforeEach, expect, it, vi, type MockInstance } from 'vitest';
import { dropTargetForExternal } from '../../../../src/external/drop-target-for-external.ts';
import { dropTargetForElements } from '../../../../src/element/adapter.ts';
import { getElements, reset } from '../../harness.ts';

let warn: MockInstance;

beforeEach(() => {
	warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
	reset();
});

afterEach(() => {
	warn.mockRestore();
});

it('should warn if registering two drop targets of the same type on an element', () => {
	const [A] = getElements('div');

	const unbind1 = dropTargetForElements({
		// @ts-expect-error - TS2322 - Value may be undefined.
		element: A
	});

	expect(warn).not.toHaveBeenCalled();

	const unbind2 = dropTargetForElements({
		// @ts-expect-error - TS2322 - Value may be undefined.
		element: A
	});

	expect(warn).toHaveBeenCalled();

	unbind1();
	unbind2();
});

it('should not warn if registering two drop targets of different types on an element', () => {
	const [A] = getElements('div');

	const unbind1 = dropTargetForElements({
		// @ts-expect-error - TS2322 - Value may be undefined.
		element: A
	});

	expect(warn).not.toHaveBeenCalled();

	const unbind2 = dropTargetForExternal({
		// @ts-expect-error - TS2322 - Value may be undefined.
		element: A
	});

	expect(warn).not.toHaveBeenCalled();

	unbind1();
	unbind2();
});

// this can mess with detecting when entering / leaving an iframe
it('should warn if registering an iframe element as a drop target', () => {
	const [iframe] = getElements('iframe');

	const unbind = dropTargetForElements({
		// @ts-expect-error - TS2322 - Value may be undefined.
		element: iframe
	});

	expect(warn).toHaveBeenCalled();

	unbind();
});
