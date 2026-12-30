/**
 * The `horizon-drag-and-drop/auto-scroll/external` entry point: scrolling while something from
 * outside the page is dragged.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { monitorForExternal } from '../external/monitor-for-external.ts';
import type { ExternalDragType, CleanupFn } from '../types.ts';

import type { ElementAutoScrollArgs, WindowAutoScrollArgs } from './types.ts';
import { makeApi } from './over-element/make-api.ts';

const api = makeApi({ monitor: monitorForExternal });

/** Scrolls a scroll container while something from outside the page is dragged near its edges, from inside it. */
export const autoScrollForExternal: (args: ElementAutoScrollArgs<ExternalDragType>) => CleanupFn =
	api.autoScroll;
/** Scrolls the window while something from outside the page is dragged near its edges. */
export const autoScrollWindowForExternal: (
	args?: WindowAutoScrollArgs<ExternalDragType>
) => CleanupFn = api.autoScrollWindow;

export type {
	AllowedAxis,
	ElementAutoScrollArgs,
	PublicConfig,
	WindowAutoScrollArgs
} from './types.ts';
