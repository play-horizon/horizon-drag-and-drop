/**
 * Automatic scrolling past the edges of an element while a text selection is dragged.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { monitorForTextSelection } from '../../text-selection/monitor-for-text-selection.ts';
import type { TextSelectionDragType, CleanupFn } from '../../types.ts';

import { makeApi } from './make-api.ts';
import type { UnsafeOverflowAutoScrollArgs } from './types.ts';

const api = makeApi({ monitor: monitorForTextSelection });

export const unsafeOverflowAutoScrollForTextSelection: (
	args: UnsafeOverflowAutoScrollArgs<TextSelectionDragType>
) => CleanupFn = api.unsafeOverflowAutoScroll;
