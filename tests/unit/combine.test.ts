/**
 * Unit tests: combine.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { expect, it } from 'vitest';
import { combine } from '../../src/combine.ts';

it('should call all combined functions', () => {
	const ordered: string[] = [];
	const first = () => ordered.push('first');
	const second = () => ordered.push('second');
	const third = () => ordered.push('third');

	const combined = combine(first, second, third);

	combined();

	expect(ordered).toEqual(['first', 'second', 'third']);
});
