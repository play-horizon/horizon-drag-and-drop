/**
 * The `horizon-drag-and-drop/auto-scroll/external` entry point: elements and windows that scroll by
 * themselves while something from another application is dragged near their edges.
 * @module
 */
export { autoScrollForExternal, autoScrollWindowForExternal } from './over-element/for-external.ts';
export { unsafeOverflowAutoScrollForExternal } from './overflow/for-external.ts';
export type {
	AllowedAxis,
	ElementAutoScrollArgs,
	ElementGetFeedbackArgs,
	PublicConfig,
	WindowAutoScrollArgs,
	WindowGetFeedbackArgs
} from './types.ts';
export type { ProvidedHitboxSpacing, UnsafeOverflowAutoScrollArgs } from './overflow/types.ts';
