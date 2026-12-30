/**
 * Unit tests of elements: drag handle guardrails.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, it, vi } from 'vitest';
import { draggable } from '../../../../src/element/adapter.ts';
import { combine } from '../../../../src/combine.ts';
import { appendToBody, reset, setElementFromPoint } from '../../harness.ts';

afterEach(reset);

it('should warn if a drag handle is parent of the draggable', () => {
	const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
	const dragHandleThatIsTheParent = document.createElement('div');
	const draggableEl = document.createElement('div');
	dragHandleThatIsTheParent.appendChild(draggableEl);
	const onGenerateDragPreview = vi.fn();
	const cleanup = combine(
		appendToBody(dragHandleThatIsTheParent),
		setElementFromPoint(dragHandleThatIsTheParent),
		// ❌ this is bad, the drag handle cannot be a parent of the draggable
		draggable({
			element: draggableEl,
			dragHandle: dragHandleThatIsTheParent,
			onGenerateDragPreview
		}),
		() => warn.mockReset()
	);

	expect(warn).toHaveBeenCalled();

	cleanup();
});

it('should warn if a drag handle is disconnected from the draggable', () => {
	const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
	// No parent/child relationship between dragHandle and element
	const dragHandle = document.createElement('div');
	const element = document.createElement('div');
	const onGenerateDragPreview = vi.fn();
	const cleanup = combine(
		appendToBody(dragHandle, element),
		setElementFromPoint(dragHandle),
		draggable({
			element: element,
			dragHandle: dragHandle,
			onGenerateDragPreview
		}),
		() => warn.mockReset()
	);

	expect(warn).toHaveBeenCalled();

	cleanup();
});
