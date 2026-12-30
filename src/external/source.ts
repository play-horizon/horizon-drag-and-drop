/**
 * What the `contains…` and `get…` functions read.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { ExternalDragPayload } from '../types.ts';

/** `ContainsSource` works for
 * 1. `monitorForNative` > `canMonitor()`
 * 2. `dropTargetForNative` > `canDrop()`
 *
 * We are also using `SourcePayload` as the parameter type for all native getters.
 * For example, `getFiles({source}: SourcePayload)`
 */
export type ContainsSource = { source: ExternalDragPayload };
export type PredicateFn = (args: ContainsSource) => boolean;
