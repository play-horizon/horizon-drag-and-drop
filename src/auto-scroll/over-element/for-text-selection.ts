/**
 * Automatic scrolling while a text selection is dragged.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { monitorForTextSelection } from '../../text-selection/monitor-for-text-selection.ts';
import type { TextSelectionDragType, CleanupFn } from '../../types.ts';

import type { ElementAutoScrollArgs, WindowAutoScrollArgs } from '../types.ts';
import { makeApi } from './make-api.ts';

const api = makeApi({ monitor: monitorForTextSelection });

export const autoScrollForTextSelection: (
	args: ElementAutoScrollArgs<TextSelectionDragType>
) => CleanupFn = api.autoScroll;
export const autoScrollWindowForTextSelection: (
	args?: WindowAutoScrollArgs<TextSelectionDragType>
) => CleanupFn = api.autoScrollWindow;
