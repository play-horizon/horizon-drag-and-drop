# horizon-drag-and-drop

<div align="center">
	<a href="https://www.npmjs.com/package/horizon-drag-and-drop">
		<img src="https://img.shields.io/npm/v/horizon-drag-and-drop.svg" alt="npm version" />
	</a>
	<a href="https://www.npmjs.com/package/horizon-drag-and-drop">
		<img src="https://img.shields.io/npm/l/horizon-drag-and-drop.svg" alt="npm license" />
	</a>
</div>

Drag and drop on the browser's own drag events, for any framework or none: elements of the page,
files and text from other applications, and dragged text selections. It also has the hitboxes to
reorder lists and trees. Drags also work in the windows a page opens, and from one to another.

**This is a modified copy of Atlassian's
[Pragmatic drag and drop](https://github.com/atlassian/pragmatic-drag-and-drop).** It starts from
version 4.0.2 of its core and 3.0.1 of its hitbox package, at commit
[`c96a4c8`](https://github.com/atlassian/pragmatic-drag-and-drop/commit/c96a4c8e86c95a5998cd5f1eb31680cff1ff5fab).
[What differs](#what-differs-from-pragmatic-drag-and-drop) is listed below. Atlassian doesn't
maintain, sponsor or endorse this package: please report its problems
[here](https://github.com/play-horizon/horizon-drag-and-drop/issues).

Try it in the [live demo](https://play-horizon.github.io/horizon-drag-and-drop), whose code is in
[`demo`](https://github.com/play-horizon/horizon-drag-and-drop/tree/main/demo).

---

## Installation

```sh
npm install horizon-drag-and-drop
```

The package holds ES modules only, compiled to ES2022, with their types. Its one dependency is
[`bind-event-listener`](https://github.com/alexreardon/bind-event-listener).

## Quick start

Make an element draggable, and another one a drop target. Each call returns a function that undoes
it, and `combine` makes one of several:

```js
import { combine } from 'horizon-drag-and-drop';
import {
	draggable,
	dropTargetForElements,
	monitorForElements
} from 'horizon-drag-and-drop/element';

const cleanup = combine(
	draggable({
		element: card,
		getInitialData: () => ({ type: 'card', id: 'card-1' })
	}),
	dropTargetForElements({
		element: column,
		canDrop: ({ source }) => source.data.type === 'card',
		getData: () => ({ columnId: 'done' }),
		onDragEnter: () => column.classList.add('over'),
		onDragLeave: () => column.classList.remove('over'),
		onDrop: () => column.classList.remove('over')
	}),
	monitorForElements({
		onDrop({ source, location }) {
			const target = location.current.dropTargets[0];
			if (target) {
				moveCard(source.data.id, target.data.columnId);
			}
		}
	})
);

// when the elements go away
cleanup();
```

Drop targets can be nested: `location.current.dropTargets` lists them from the innermost out.

## Entry points

| Import from                            | What it holds                                                                                                                                                                                                                                                                                                        |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `horizon-drag-and-drop`                | `combine`, `once`, `reorder`, `preventUnhandled`, and the types every kind of drag shares                                                                                                                                                                                                                            |
| `horizon-drag-and-drop/element`        | Dragged elements: `draggable`, `dropTargetForElements`, `monitorForElements`; the drag's picture: `setCustomNativeDragPreview`, `pointerOutsideOfPreview`, `centerUnderPointer`, `preserveOffsetOnSource`, `disableNativeDragPreview`, `scrollJustEnoughIntoView`; `blockDraggingToIFrames`, `formatURLsForExternal` |
| `horizon-drag-and-drop/external`       | Files, text and links from outside the page: `dropTargetForExternal`, `monitorForExternal`, `containsFiles`, `getFiles`, `containsText`, `getText`, `containsHTML`, `getHTML`, `containsURLs`, `getURLs`, `some`                                                                                                     |
| `horizon-drag-and-drop/text-selection` | Dragged text selections: `dropTargetForTextSelection`, `monitorForTextSelection`                                                                                                                                                                                                                                     |
| `horizon-drag-and-drop/closest-edge`   | The edge of a drop target nearest the pointer: `attachClosestEdge`, `extractClosestEdge`, `reorderWithEdge`, `getReorderDestinationIndex`                                                                                                                                                                            |
| `horizon-drag-and-drop/list-item`      | What a drop on a list item does (reorder before or after, combine): `attachInstruction`, `extractInstruction`                                                                                                                                                                                                        |
| `horizon-drag-and-drop/tree-item`      | What a drop on a tree item does (reorder above or below, make a child, move out): `attachInstruction`, `extractInstruction`                                                                                                                                                                                          |

The types of each function are its reference: they document every argument.

## Reordering a list

```js
import {
	attachClosestEdge,
	extractClosestEdge,
	reorderWithEdge
} from 'horizon-drag-and-drop/closest-edge';
import { dropTargetForElements } from 'horizon-drag-and-drop/element';

dropTargetForElements({
	element: item,
	getData: ({ input, element }) =>
		attachClosestEdge({ index }, { input, element, allowedEdges: ['top', 'bottom'] }),
	onDrop({ self, source }) {
		items = reorderWithEdge({
			list: items,
			startIndex: source.data.index,
			indexOfTarget: self.data.index,
			closestEdgeOfTarget: extractClosestEdge(self.data),
			axis: 'vertical'
		});
	}
});
```

## The drag's picture

By default the browser draws the dragged element. To draw something else:

```js
import {
	draggable,
	pointerOutsideOfPreview,
	setCustomNativeDragPreview
} from 'horizon-drag-and-drop/element';

draggable({
	element: card,
	onGenerateDragPreview({ nativeSetDragImage }) {
		setCustomNativeDragPreview({
			nativeSetDragImage,
			getOffset: pointerOutsideOfPreview({ x: '16px', y: '8px' }),
			render({ container }) {
				container.textContent = '3 cards';
			}
		});
	}
});
```

`render` can return a function that cleans up, called once the browser has its picture.

## Several windows

A page can open a window with `window.open`, move elements into it and go on running their code. A
same-origin iframe works the same way. Drags work inside each of these windows and from one to
another, with the same calls:

```js
const popup = window.open('/panel', '', 'popup,width=400,height=600');

popup.addEventListener('load', () => {
	popup.document.body.append(panel);
	const cleanup = dropTargetForElements({ element: panel, onDrop: addCard });
	popup.addEventListener('pagehide', cleanup);
});
```

- **Register an element once it is in its window.** When it moves to another one, run its cleanup and
  register it again.
- The library must be loaded once, in the page that opened the windows.
- `clientX` and `clientY` are relative to the last window the pointer was in.
- When the window a drag started from closes, the drag ends as a cancelled one. When another window
  closes under the pointer, its drop targets are left and the drag goes on, unless it came from
  outside the browser: it then ends, and starts again in the next window it enters.

Two limits come from the browsers, and are the same with no library in the page. We saw them in the
builds that Playwright ships, and haven't tried them in Safari:

- **Firefox on macOS** can lose a drop made in the fraction of a second after a window closed: the
  drag ends as one dropped on nothing.
- **WebKit on Linux** (seen with X11) leaves the system's window that holds the drag's picture on the
  screen after a drop. The page doesn't hear the mouse where that window is. macOS isn't affected.

## Testing

The library ignores a drag event that has no `dataTransfer`, and says so in the console outside
production.

- **In a unit test**, jsdom has no `DragEvent`: give it one, such as the polyfill of
  [`@atlaskit/pragmatic-drag-and-drop-unit-testing`](https://www.npmjs.com/package/@atlaskit/pragmatic-drag-and-drop-unit-testing).
  `onDragStart` and `onDrag` run in an animation frame: wait for one after the event.
- **In a browser test**, move the pointer rather than dispatch made-up events: Playwright's
  `page.mouse` starts real drags. It stays in one page though: a drag between two windows needs the
  system's pointer.

## What differs from Pragmatic drag and drop

Compared with the versions [NOTICE](./NOTICE) names:

- **Drags work in several windows**: see [above](#several-windows).
- **One package.** Core and hitbox are one package, and the others aren't in it (auto-scroll, React
  components, live region, migration tools, documentation).
- **New import paths**, in the table below. Names and signatures are the same.
- **ES modules only**, compiled to ES2022: there is no CommonJS build.
- **One dependency**: `@babel/runtime` and `raf-schd` are gone.
- `reorder` returns an empty list for an empty list, not a list that holds `undefined`.
- The attributes and the media type the library writes are named after this package. A page can use
  both libraries, but neither sees the other's elements.

| `@atlaskit/pragmatic-drag-and-drop…`                                  | `horizon-drag-and-drop…`   |
| --------------------------------------------------------------------- | -------------------------- |
| `/combine`, `/reorder`, `/prevent-unhandled`, `/utils/once`, `/types` | (the package itself)       |
| `/element/*`, `/utils/*` for the drag's picture, iframes and URLs     | `/element`                 |
| `/external/*`, `/utils/contains-*`, `/utils/get-*`, `/utils/some`     | `/external`                |
| `/adapter/*-text-selection`                                           | `/text-selection`          |
| `-hitbox/closest-edge`, `-hitbox/util/*`                              | `/closest-edge`            |
| `-hitbox/list-item`, `-hitbox/tree-item`                              | `/list-item`, `/tree-item` |

## Contributing

[CONTRIBUTING.md](./CONTRIBUTING.md) says how to run the checks and open a pull request, and
[SECURITY.md](./SECURITY.md) how to report a vulnerability.

## License

[Apache License 2.0](./LICENSE). [NOTICE](./NOTICE) holds the copyright notices of the original.
