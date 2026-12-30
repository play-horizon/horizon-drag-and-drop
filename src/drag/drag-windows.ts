/**
 * Which window each location of the active drag is in, and which one the drag started from: the
 * `clientX` and `clientY` of a location's input are relative to that window.
 * @module
 */
import type { DragLocation } from '../types.ts';

const windows = new WeakMap<DragLocation, Window>();
let sourceWindow: Window | null = null;

/** Records the window a location is in, and returns the location. */
export function locateIn(view: Window, location: DragLocation): DragLocation {
	windows.set(location, view);
	return location;
}

/** The window a location is in. */
export function getWindowOfLocation(location: DragLocation): Window {
	return windows.get(location) ?? window;
}

/** Records the window the active drag started from, `null` once it has ended. */
export function setSourceWindow(view: Window | null): void {
	sourceWindow = view;
}

/** The window the active drag started from, the page's own when there is no drag. */
export function getSourceWindow(): Window {
	return sourceWindow ?? window;
}
