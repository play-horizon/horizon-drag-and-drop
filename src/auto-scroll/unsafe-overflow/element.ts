/**
 * The `horizon-drag-and-drop/auto-scroll/unsafe-overflow/element` entry point: scrolling a
 * container from outside it while an element is dragged.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { monitorForElements } from '../../element/adapter.ts';
import type { ElementDragType, CleanupFn } from '../../types.ts';

import { makeApi } from './make-api.ts';
import type { UnsafeOverflowAutoScrollArgs } from './types.ts';

const api = makeApi({ monitor: monitorForElements });

/**
 * Scrolls a scroll container while an element is dragged near its edges, from outside it. Use it with
 * `autoScrollForElements()`, which scrolls from inside.
 */
export const unsafeOverflowAutoScrollForElements: (
	args: UnsafeOverflowAutoScrollArgs<ElementDragType>
) => CleanupFn = api.unsafeOverflowAutoScroll;

export type { ProvidedHitboxSpacing, UnsafeOverflowAutoScrollArgs } from './types.ts';
