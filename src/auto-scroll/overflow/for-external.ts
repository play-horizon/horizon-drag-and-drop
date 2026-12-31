/**
 * Automatic scrolling past the edges of an element while something from another application is
 * dragged.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { monitorForExternal } from '../../external/monitor-for-external.ts';
import type { ExternalDragType, CleanupFn } from '../../types.ts';

import { makeApi } from './make-api.ts';
import type { UnsafeOverflowAutoScrollArgs } from './types.ts';

const api = makeApi({ monitor: monitorForExternal });

export const unsafeOverflowAutoScrollForExternal: (
	args: UnsafeOverflowAutoScrollArgs<ExternalDragType>
) => CleanupFn = api.unsafeOverflowAutoScroll;
