/**
 * The `horizon-drag-and-drop/auto-scroll/text-selection` entry point: elements and windows that
 * scroll by themselves while a text selection is dragged near their edges.
 * @module
 */
export {
	autoScrollForTextSelection,
	autoScrollWindowForTextSelection
} from './over-element/for-text-selection.ts';
export { unsafeOverflowAutoScrollForTextSelection } from './overflow/for-text-selection.ts';
export type {
	AllowedAxis,
	ElementAutoScrollArgs,
	ElementGetFeedbackArgs,
	PublicConfig,
	WindowAutoScrollArgs,
	WindowGetFeedbackArgs
} from './types.ts';
export type { ProvidedHitboxSpacing, UnsafeOverflowAutoScrollArgs } from './overflow/types.ts';
