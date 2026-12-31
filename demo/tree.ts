/**
 * The tree's data, and how an item moves in it.
 * @module
 */
import type { Instruction } from '../src/tree-item/index.ts';

export interface TreeItem {
	/** Different from every other one of the tree. */
	readonly name: string;
	readonly children?: readonly TreeItem[];
}

/** An item as the tree shows it: its line, and what the lines around it are to it. */
export interface TreeLine {
	readonly item: TreeItem;
	readonly level: number;
	/** The items it is in, from the outermost to its parent. */
	readonly parents: readonly string[];
	readonly siblings: readonly TreeItem[];
	/** The level nearest to the edge that an item right after a last one can have. */
	readonly lowestLevelAfter: number;
}

export function listLines(
	siblings: readonly TreeItem[],
	parents: readonly string[] = [],
	lowestLevelAfter = 0
): TreeLine[] {
	const level = parents.length;
	return siblings.flatMap((item) => [
		{ item, level, parents, siblings, lowestLevelAfter },
		...listLines(
			item.children ?? [],
			[...parents, item.name],
			item === siblings.at(-1) ? lowestLevelAfter : level
		)
	]);
}

/** The tree, once the item `name` is where dropping it on `target` puts it. */
export function applyDrop(
	tree: readonly TreeItem[],
	name: string,
	target: string,
	instruction: Instruction
): readonly TreeItem[] {
	switch (instruction.type) {
		case 'reorder-above':
			return moveItem(tree, name, { before: target });
		case 'reorder-below':
			return moveItem(tree, name, { after: target });
		case 'make-child':
			return moveItem(tree, name, { firstIn: target });
		case 'reparent': {
			const line = listLines(tree).find(({ item }) => item.name === target);
			const parent = line?.parents[instruction.desiredLevel];
			return parent === undefined ? tree : moveItem(tree, name, { after: parent });
		}
		case 'instruction-blocked':
			return tree;
	}
}

/** The tree, once an arrow key moved the item: up, down, out of its parent or in the one above. */
export function applyKey(
	tree: readonly TreeItem[],
	name: string,
	key: string
): readonly TreeItem[] {
	const line = listLines(tree).find(({ item }) => item.name === name);
	if (!line) {
		return tree;
	}
	const index = line.siblings.findIndex((sibling) => sibling.name === name);
	const above = line.siblings[index - 1]?.name;
	const below = line.siblings[index + 1]?.name;
	const parent = line.parents.at(-1);
	if (key === 'ArrowUp' && above !== undefined) {
		return moveItem(tree, name, { before: above });
	}
	if (key === 'ArrowDown' && below !== undefined) {
		return moveItem(tree, name, { after: below });
	}
	if (key === 'ArrowLeft' && parent !== undefined) {
		return moveItem(tree, name, { after: parent });
	}
	if (key === 'ArrowRight' && above !== undefined) {
		return moveItem(tree, name, { lastIn: above });
	}
	return tree;
}

type Place =
	| { readonly before: string }
	| { readonly after: string }
	| { readonly firstIn: string }
	| { readonly lastIn: string };

function moveItem(tree: readonly TreeItem[], name: string, place: Place): readonly TreeItem[] {
	const item = listLines(tree).find((line) => line.item.name === name)?.item;
	return item ? insert(remove(tree, name), item, place) : tree;
}

function remove(items: readonly TreeItem[], name: string): TreeItem[] {
	return items
		.filter((item) => item.name !== name)
		.map((item) => ({ ...item, children: remove(item.children ?? [], name) }));
}

function insert(items: readonly TreeItem[], added: TreeItem, place: Place): TreeItem[] {
	return items.flatMap((item) => {
		const children = insert(item.children ?? [], added, place);
		if ('before' in place && place.before === item.name) {
			return [added, item];
		}
		if ('after' in place && place.after === item.name) {
			return [item, added];
		}
		if ('firstIn' in place && place.firstIn === item.name) {
			return [{ ...item, children: [added, ...children] }];
		}
		if ('lastIn' in place && place.lastIn === item.name) {
			return [{ ...item, children: [...children, added] }];
		}
		return [{ ...item, children }];
	});
}
