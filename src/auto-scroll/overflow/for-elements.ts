/**
 * Automatic scrolling past the edges of an element while an element is dragged.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { monitorForElements } from '../../element/adapter.ts';
import type { ElementDragType, CleanupFn } from '../../types.ts';

import { makeApi } from './make-api.ts';
import type { UnsafeOverflowAutoScrollArgs } from './types.ts';

const api = makeApi({ monitor: monitorForElements });

export const unsafeOverflowAutoScrollForElements: (
	args: UnsafeOverflowAutoScrollArgs<ElementDragType>
) => CleanupFn = api.unsafeOverflowAutoScroll;
