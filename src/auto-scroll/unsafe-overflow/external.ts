/**
 * The `horizon-drag-and-drop/auto-scroll/unsafe-overflow/external` entry point: scrolling a
 * container from outside it while something from outside the page is dragged.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { monitorForExternal } from '../../external/monitor-for-external.ts';
import type { ExternalDragType, CleanupFn } from '../../types.ts';

import { makeApi } from './make-api.ts';
import type { UnsafeOverflowAutoScrollArgs } from './types.ts';

const api = makeApi({ monitor: monitorForExternal });

/**
 * Scrolls a scroll container while something from outside the page is dragged near its edges, from outside it. Use it with
 * `autoScrollForExternal()`, which scrolls from inside.
 */
export const unsafeOverflowAutoScrollForExternal: (
	args: UnsafeOverflowAutoScrollArgs<ExternalDragType>
) => CleanupFn = api.unsafeOverflowAutoScroll;

export type { ProvidedHitboxSpacing, UnsafeOverflowAutoScrollArgs } from './types.ts';
