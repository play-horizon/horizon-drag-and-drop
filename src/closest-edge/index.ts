/**
 * The `horizon-drag-and-drop/closest-edge` entry point: which edge of a drop target the pointer is
 * closest to, and reordering a list by it.
 * @module
 */
export { attachClosestEdge } from './attach-closest-edge.ts';
export type { Edge } from './edge.ts';
export { extractClosestEdge } from './extract-closest-edge.ts';
export { getReorderDestinationIndex } from './get-reorder-destination-index.ts';
export { reorderWithEdge } from './reorder-with-edge.ts';
