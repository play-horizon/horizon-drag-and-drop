/**
 * Lists whose items are reordered, and moved from one list to another when there are several, by
 * dragging them or with the arrow keys.
 * @module
 */
import { autoScrollForElements } from '../src/auto-scroll/element.ts';
import { attachClosestEdge, extractClosestEdge } from '../src/closest-edge/index.ts';
import { draggable, dropTargetForElements, monitorForElements } from '../src/element/index.ts';
import { combine, type CleanupFn } from '../src/index.ts';
import { announce } from '../src/live-region/index.ts';

export interface List {
	readonly name: string;
	readonly element: HTMLElement;
	/** What the items say, each different from the others of every list. */
	items: string[];
}

/** Shows the lists. The function it returns shows them again, once one is in another window. */
export function makeSortable(lists: readonly List[]): () => void {
	// what tells the items of these lists from those of the other examples
	const group = Symbol('lists');
	let cleanup: CleanupFn | undefined;

	function render(): void {
		cleanup?.();
		cleanup = combine(...lists.map(renderList));
	}

	function renderList(list: List): CleanupFn {
		const cleanups = list.items.map((item) => {
			const element = list.element.ownerDocument.createElement('li');
			element.textContent = item;
			// with it, screen readers leave the arrow keys to the page
			element.role = 'option';
			element.tabIndex = 0;
			element.setAttribute('aria-describedby', 'keys');
			element.addEventListener('keydown', (event) => moveWithKey(event, item, list));
			list.element.append(element);
			return combine(makeItemDraggable(element, item), () => element.remove());
		});
		return combine(
			...cleanups,
			autoScrollForElements({ element: list.element }),
			dropTargetForElements({
				element: list.element,
				canDrop: ({ source }) => source.data['group'] === group,
				getData: () => ({ list }),
				onDragEnter: () => list.element.classList.add('over'),
				onDragLeave: () => list.element.classList.remove('over'),
				onDrop: () => list.element.classList.remove('over')
			})
		);
	}

	function makeItemDraggable(element: HTMLElement, item: string): CleanupFn {
		return combine(
			draggable({
				element,
				getInitialData: () => ({ group, item }),
				onDragStart: () => element.classList.add('dragged'),
				onDrop: () => element.classList.remove('dragged')
			}),
			dropTargetForElements({
				element,
				canDrop: ({ source }) => source.data['group'] === group,
				getData: ({ input, element }) =>
					attachClosestEdge({ item }, { input, element, allowedEdges: ['top', 'bottom'] }),
				// between two items, and under the last one
				getIsSticky: () => true,
				onDrag({ self, source }) {
					element.dataset['edge'] =
						source.data['item'] === item ? '' : (extractClosestEdge(self.data) ?? '');
				},
				onDragLeave: () => delete element.dataset['edge'],
				onDrop: () => delete element.dataset['edge']
			})
		);
	}

	/**
	 * Moves an item in `list`, before the one that is at `index` once it is taken out, and says so to the
	 * screen readers.
	 */
	function move(item: string, list: List, index: number): void {
		for (const other of lists) {
			other.items = other.items.filter((name) => name !== item);
		}
		list.items.splice(index, 0, item);
		render();
		const { name, items } = list;
		announce(`${item} moved to ${name}, ${items.indexOf(item) + 1} of ${items.length}.`);
	}

	function moveWithKey(event: KeyboardEvent, item: string, list: List): void {
		const index = list.items.indexOf(item);
		const column = lists.indexOf(list);
		const places: Record<string, [List | undefined, number]> = {
			ArrowUp: [list, Math.max(index - 1, 0)],
			ArrowDown: [list, index + 1],
			ArrowLeft: [lists[column - 1], index],
			ArrowRight: [lists[column + 1], index]
		};
		const [destination, newIndex] = places[event.key] ?? [];
		if (!destination || newIndex === undefined) {
			return;
		}
		event.preventDefault();
		move(item, destination, newIndex);
		// a page can't give the focus to another window: it stays in the list the item left
		const isInSameWindow = destination.element.ownerDocument === list.element.ownerDocument;
		const next = isInSameWindow
			? destination.element.children[destination.items.indexOf(item)]
			: (list.element.children[index] ?? list.element.lastElementChild);
		(next as HTMLElement | null)?.focus();
	}

	monitorForElements({
		canMonitor: ({ source }) => source.data['group'] === group,
		onDrop({ source, location }) {
			const item = source.data['item'] as string;
			const { dropTargets } = location.current;
			const list = dropTargets.find(({ data }) => 'list' in data)?.data['list'] as List | undefined;
			if (!list) {
				return;
			}
			const target = dropTargets.find(({ data }) => 'item' in data);
			if (!target) {
				move(item, list, list.items.length);
				return;
			}
			const others = list.items.filter((name) => name !== item);
			const index = others.indexOf(target.data['item'] as string);
			if (index !== -1) {
				const newIndex = extractClosestEdge(target.data) === 'bottom' ? index + 1 : index;
				move(item, list, newIndex);
			}
		}
	});
	render();
	return render;
}
