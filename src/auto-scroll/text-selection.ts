/**
 * The `horizon-drag-and-drop/auto-scroll/text-selection` entry point: scrolling while selected
 * text is dragged.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { monitorForTextSelection } from '../text-selection/monitor-for-text-selection.ts';
import type { TextSelectionDragType, CleanupFn } from '../types.ts';

import type { ElementAutoScrollArgs, WindowAutoScrollArgs } from './types.ts';
import { makeApi } from './over-element/make-api.ts';

const api = makeApi({ monitor: monitorForTextSelection });

/** Scrolls a scroll container while selected text is dragged near its edges, from inside it. */
export const autoScrollForTextSelection: (
	args: ElementAutoScrollArgs<TextSelectionDragType>
) => CleanupFn = api.autoScroll;
/** Scrolls the window while selected text is dragged near its edges. */
export const autoScrollWindowForTextSelection: (
	args?: WindowAutoScrollArgs<TextSelectionDragType>
) => CleanupFn = api.autoScrollWindow;

export type {
	AllowedAxis,
	ElementAutoScrollArgs,
	PublicConfig,
	WindowAutoScrollArgs
} from './types.ts';
