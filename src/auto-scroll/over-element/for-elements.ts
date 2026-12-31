/**
 * Automatic scrolling while an element is dragged.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { monitorForElements } from '../../element/adapter.ts';
import type { ElementDragType, CleanupFn } from '../../types.ts';

import type { ElementAutoScrollArgs, WindowAutoScrollArgs } from '../types.ts';
import { makeApi } from './make-api.ts';

const api = makeApi({ monitor: monitorForElements });

export const autoScrollForElements: (args: ElementAutoScrollArgs<ElementDragType>) => CleanupFn =
	api.autoScroll;
export const autoScrollWindowForElements: (
	args?: WindowAutoScrollArgs<ElementDragType>
) => CleanupFn = api.autoScrollWindow;
