/**
 * Gives back the same object as long as its values stay the same.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { isShallowEqual } from './is-shallow-equal.ts';

type TData = Record<string, unknown>;

/**
 * Used to store a stable object, which returns a new object only if one of the values has changed
 */
export function stable<T extends TData>(isEqual: (a: T, b: T) => boolean = isShallowEqual): any {
	let cache: { value: T } | null = null;

	return (value: T): T => {
		if (cache && isEqual(cache.value, value)) {
			return cache.value;
		}
		cache = { value };
		return cache.value;
	};
}
