/**
 * The key of the closest edge in a drop target's data.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
// using a symbol so we can guarantee a key with a unique value
export const uniqueKey: unique symbol = Symbol('closestEdge');
