/**
 * Whether the caller lets an element scroll on an axis.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { AllowedAxis, Axis } from './types.ts';

export function isAxisAllowed(axis: Axis, allowedAxis: AllowedAxis): boolean {
	return allowedAxis === 'all' || axis === allowedAxis;
}
