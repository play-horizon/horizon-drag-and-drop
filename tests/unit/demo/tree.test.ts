/**
 * Unit tests of demo/tree.ts: where a drop and an arrow key put an item of the tree.
 * @module
 */
import { expect, test } from 'vitest';

import { applyDrop, applyKey, listLines, type TreeItem } from '../../../demo/tree.ts';

const tree: readonly TreeItem[] = [
	{ name: 'a', children: [{ name: 'b', children: [{ name: 'c' }] }, { name: 'd' }] },
	{ name: 'e' }
];

/** Each line of the tree, its level before its name. */
const show = (items: readonly TreeItem[]) =>
	listLines(items).map(({ item, level }) => `${level}${item.name}`);

const levels = { currentLevel: 0, indentPerLevel: 24 };

test.each([
	['above an item', 'e', 'b', { type: 'reorder-above' }, ['0a', '1e', '1b', '2c', '1d']],
	['below an item', 'b', 'e', { type: 'reorder-below' }, ['0a', '1d', '0e', '0b', '1c']],
	['in an item, first', 'e', 'a', { type: 'make-child' }, ['0a', '1e', '1b', '2c', '1d']],
	[
		'out of one parent',
		'e',
		'c',
		{ type: 'reparent', desiredLevel: 1 },
		['0a', '1b', '2c', '1e', '1d']
	],
	[
		'out of every parent',
		'd',
		'c',
		{ type: 'reparent', desiredLevel: 0 },
		['0a', '1b', '2c', '0d', '0e']
	]
] as const)('a drop puts an item %s', (_place, name, target, instruction, expected) => {
	expect(show(applyDrop(tree, name, target, { ...levels, ...instruction }))).toEqual(expected);
});

test('an item after a last one can be as far out as the last of its parents that nothing follows', () => {
	const levels = listLines([
		...tree,
		{ name: 'f', children: [{ name: 'g', children: [{ name: 'h' }] }] }
	]).map(({ item, lowestLevelAfter }) => `${item.name}${lowestLevelAfter}`);

	// c is the last of b, which d follows; h ends g and f
	expect(levels).toEqual(['a0', 'b0', 'c1', 'd0', 'e0', 'f0', 'g0', 'h0']);
});

test.each([
	['ArrowUp', 'd', ['0a', '1d', '1b', '2c', '0e']],
	['ArrowDown', 'b', ['0a', '1d', '1b', '2c', '0e']],
	['ArrowLeft', 'c', ['0a', '1b', '1c', '1d', '0e']],
	['ArrowRight', 'e', ['0a', '1b', '2c', '1d', '1e']],
	['ArrowUp', 'a', ['0a', '1b', '2c', '1d', '0e']],
	['ArrowRight', 'a', ['0a', '1b', '2c', '1d', '0e']],
	['ArrowLeft', 'a', ['0a', '1b', '2c', '1d', '0e']]
])('%s moves %s where it can go', (key, name, expected) => {
	expect(show(applyKey(tree, name, key))).toEqual(expected);
});
