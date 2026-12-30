/**
 * The `horizon-drag-and-drop/auto-scroll/unsafe-overflow/text-selection` entry point: scrolling a
 * container from outside it while selected text is dragged.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { monitorForTextSelection } from '../../text-selection/monitor-for-text-selection.ts';
import type { TextSelectionDragType, CleanupFn } from '../../types.ts';

import { makeApi } from './make-api.ts';
import type { UnsafeOverflowAutoScrollArgs } from './types.ts';

const api = makeApi({ monitor: monitorForTextSelection });

/**
 * Scrolls a scroll container while selected text is dragged near its edges, from outside it. Use it with
 * `autoScrollForTextSelection()`, which scrolls from inside.
 */
export const unsafeOverflowAutoScrollForTextSelection: (
	args: UnsafeOverflowAutoScrollArgs<TextSelectionDragType>
) => CleanupFn = api.unsafeOverflowAutoScroll;

export type { ProvidedHitboxSpacing, UnsafeOverflowAutoScrollArgs } from './types.ts';
