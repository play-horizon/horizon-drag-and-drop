/**
 * Automatic scrolling while something from another application is dragged.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { monitorForExternal } from '../../external/monitor-for-external.ts';
import type { ExternalDragType, CleanupFn } from '../../types.ts';

import type { ElementAutoScrollArgs, WindowAutoScrollArgs } from '../types.ts';
import { makeApi } from './make-api.ts';

const api = makeApi({ monitor: monitorForExternal });

export const autoScrollForExternal: (args: ElementAutoScrollArgs<ExternalDragType>) => CleanupFn =
	api.autoScroll;
export const autoScrollWindowForExternal: (
	args?: WindowAutoScrollArgs<ExternalDragType>
) => CleanupFn = api.autoScrollWindow;
