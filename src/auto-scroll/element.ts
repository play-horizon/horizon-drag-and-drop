/**
 * The `horizon-drag-and-drop/auto-scroll/element` entry point: elements and windows that scroll by
 * themselves while elements are dragged near their edges.
 * @module
 */
export { autoScrollForElements, autoScrollWindowForElements } from './over-element/for-elements.ts';
export { unsafeOverflowAutoScrollForElements } from './overflow/for-elements.ts';
export type {
	AllowedAxis,
	ElementAutoScrollArgs,
	ElementGetFeedbackArgs,
	PublicConfig,
	WindowAutoScrollArgs,
	WindowGetFeedbackArgs
} from './types.ts';
export type { ProvidedHitboxSpacing, UnsafeOverflowAutoScrollArgs } from './overflow/types.ts';
