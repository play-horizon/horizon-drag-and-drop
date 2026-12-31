/**
 * The media types of a drag that callers may see.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import type { NativeMediaType } from '../types.ts';
import { isAnAvailableType } from './is-an-available-type.ts';

export function getAvailableTypes(transfer: DataTransfer): NativeMediaType[] {
	return Array.from(transfer.types).filter((type) =>
		isAnAvailableType({ type, value: transfer.getData(type) })
	);
}
