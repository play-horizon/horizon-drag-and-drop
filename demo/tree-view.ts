/**
 * The tree on the page: its lines are moved by dragging them or with the arrow keys.
 * @module
 */
import { draggable, dropTargetForElements } from '../src/element/index.ts';
import { combine, type CleanupFn } from '../src/index.ts';
import {
	attachInstruction,
	extractInstruction,
	type Instruction,
	type ItemMode
} from '../src/tree-item/index.ts';
import { applyDrop, applyKey, listLines, type TreeItem, type TreeLine } from './tree.ts';

/** How far a level is from the one above it, in pixels. */
const indentPerLevel = 24;

export function showTree(container: HTMLElement, start: readonly TreeItem[]): void {
	let tree = start;
	let cleanup: CleanupFn | undefined;

	function render(): void {
		cleanup?.();
		cleanup = combine(...listLines(tree).map(renderLine));
	}

	function renderLine(line: TreeLine): CleanupFn {
		const { name } = line.item;
		const element = document.createElement('li');
		element.textContent = name;
		element.tabIndex = 0;
		element.role = 'treeitem';
		element.setAttribute('aria-describedby', 'keys');
		element.ariaLevel = String(line.level + 1);
		element.dataset['name'] = name;
		element.style.setProperty('--indent', `${line.level * indentPerLevel}px`);
		element.addEventListener('keydown', (event) => {
			if (!event.key.startsWith('Arrow')) {
				return;
			}
			event.preventDefault();
			tree = applyKey(tree, name, event.key);
			render();
			container.querySelector<HTMLElement>(`[data-name="${CSS.escape(name)}"]`)?.focus();
		});
		container.append(element);
		return combine(makeLineDraggable(element, line), () => element.remove());
	}

	function makeLineDraggable(element: HTMLElement, line: TreeLine): CleanupFn {
		const { name } = line.item;
		return combine(
			draggable({
				element,
				getInitialData: () => ({ treeItem: name }),
				onDragStart: () => element.classList.add('dragged'),
				onDrop: () => element.classList.remove('dragged')
			}),
			dropTargetForElements({
				element,
				canDrop: ({ source }) =>
					'treeItem' in source.data &&
					![name, ...line.parents].includes(source.data['treeItem'] as string),
				getData: ({ input, element }) =>
					attachInstruction(
						{},
						{ input, element, currentLevel: line.level, indentPerLevel, mode: getMode(line) }
					),
				onDrag: ({ self }) => showInstruction(element, readInstruction(line, self.data)),
				onDragLeave: () => showInstruction(element, null),
				onDrop({ self, source }) {
					const instruction = readInstruction(line, self.data);
					if (instruction) {
						tree = applyDrop(tree, source.data['treeItem'] as string, name, instruction);
						render();
					}
				}
			})
		);
	}

	render();
}

function getMode({ item, siblings }: TreeLine): ItemMode {
	if (item.children?.length) {
		return 'expanded';
	}
	return siblings.at(-1) === item ? 'last-in-group' : 'standard';
}

/** What a drop on the line would do. It only moves out to the levels that can follow the line. */
function readInstruction(
	{ lowestLevelAfter }: TreeLine,
	data: Record<string | symbol, unknown>
): Instruction | null {
	const instruction = extractInstruction(data);
	return instruction?.type === 'reparent'
		? { ...instruction, desiredLevel: Math.max(instruction.desiredLevel, lowestLevelAfter) }
		: instruction;
}

function showInstruction(element: HTMLElement, instruction: Instruction | null): void {
	element.dataset['instruction'] = instruction?.type ?? '';
	const level = instruction?.type === 'reparent' ? instruction.desiredLevel : undefined;
	element.style.setProperty(
		'--line-indent',
		level === undefined ? 'var(--indent)' : `${level * indentPerLevel}px`
	);
}
