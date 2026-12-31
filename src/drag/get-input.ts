/**
 * Reads the user's input from a drag event.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { type Input } from '../types.ts';

export function getInput(event: DragEvent): Input {
	return {
		altKey: event.altKey,
		button: event.button,
		buttons: event.buttons,
		ctrlKey: event.ctrlKey,
		metaKey: event.metaKey,
		shiftKey: event.shiftKey,
		clientX: event.clientX,
		clientY: event.clientY,
		pageX: event.pageX,
		pageY: event.pageY
	};
}
