/**
 * The `horizon-drag-and-drop/auto-scroll/element` entry point: scrolling while an element is
 * dragged.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { monitorForElements } from '../element/adapter.ts';
import type { ElementDragType, CleanupFn } from '../types.ts';

import type { ElementAutoScrollArgs, WindowAutoScrollArgs } from './types.ts';
import { makeApi } from './over-element/make-api.ts';

const api = makeApi({ monitor: monitorForElements });

/** Scrolls a scroll container while an element is dragged near its edges, from inside it. */
export const autoScrollForElements: (args: ElementAutoScrollArgs<ElementDragType>) => CleanupFn =
	api.autoScroll;
/** Scrolls the window while an element is dragged near its edges. */
export const autoScrollWindowForElements: (
	args?: WindowAutoScrollArgs<ElementDragType>
) => CleanupFn = api.autoScrollWindow;

export type {
	AllowedAxis,
	ElementAutoScrollArgs,
	PublicConfig,
	WindowAutoScrollArgs
} from './types.ts';
