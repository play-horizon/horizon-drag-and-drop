/**
 * Marks the events that enter and leave a window in Safari, which reports neither.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { bindAll } from 'bind-event-listener';

import { isSafari } from '../browser/is-safari.ts';
import { bindInEveryWindow } from './tracked-windows.ts';

/* For "dragenter" events, the browser should set `relatedTarget` to the previous element.
 * For external drag operations, our first "dragenter" event should have a `event.relatedTarget` of `null`.
 *
 *  Unfortunately in Safari `event.relatedTarget` is *always* set to `null`
 *  Safari bug: https://bugs.webkit.org/show_bug.cgi?id=242627
 *  To work around this we count "dragenter" and "dragleave" events */
// Using symbols for event properties so we don't clash with
// anything on the `event` object
export const symbols: {
	isLeavingWindow: symbol;
	isEnteringWindow: symbol;
} = {
	isLeavingWindow: Symbol('leaving'),
	isEnteringWindow: Symbol('entering')
};

(function fixSafari() {
	// Don't do anything when server side rendering
	if (typeof window === 'undefined') {
		return;
	}

	// rather than checking the userAgent for "jsdom" we can do this check
	// so that the check will be removed completely in production code
	if (process.env.NODE_ENV === 'test' || process.env.NODE_ENV === 'testing') {
		return;
	}

	if (!isSafari()) {
		return;
	}

	type State = {
		enterCount: number;
		isOverWindow: boolean;
	};

	function getInitialState(): State {
		return {
			enterCount: 0,
			isOverWindow: false
		};
	}

	const states = new Map<Window, State>();

	// A drag that ends does so in every window: the one it ends in doesn't hear the "dragend" of the
	// one it started from.
	function resetStates() {
		for (const view of states.keys()) {
			states.set(view, getInitialState());
		}
	}

	// These event listeners are bound for as long as each window lasts
	// We don't bother cleaning up these event listeners (for now)
	// as this workaround is only for Safari

	// This is how the event count works:
	//
	// lift (+1 enterCount)
	// - dragstart(draggable) [enterCount: 0]
	// - dragenter(draggable) [enterCount: 1]
	// leaving draggable (+0 enterCount)
	// - dragenter(document.body) [enterCount: 2]
	// - dragleave(draggable) [enterCount: 1]
	// leaving window (-1 enterCount)
	// - dragleave(document.body) [enterCount: 0] {leaving the window}

	// Things to note:
	// - dragenter and dragleave bubble
	// - the first dragenter when entering a window might not be on `window`
	//   - it could be on an element that is pressed up against the window
	//   - (so we cannot rely on `event.target` values)

	bindInEveryWindow((view) => {
		states.set(view, getInitialState());

		function getState(): State {
			return states.get(view) ?? getInitialState();
		}

		const unbind = bindAll(
			view,
			[
				{
					type: 'dragstart',
					listener: () => {
						const state = getState();
						state.enterCount = 0;
						// drag start occurs in the source window
						state.isOverWindow = true;
						// When a drag first starts it will also trigger a "dragenter" on the draggable element
					}
				},
				{
					type: 'drop',
					listener: resetStates
				},
				{
					type: 'dragend',
					listener: resetStates
				},
				{
					type: 'dragenter',
					listener: (event: DragEvent) => {
						const state = getState();
						if (!state.isOverWindow && state.enterCount === 0) {
							// Patching the `event` object
							// The `event` object is shared with all event listeners for the event
							(event as any)[symbols.isEnteringWindow] = true;
						}
						state.isOverWindow = true;
						state.enterCount++;
					}
				},
				{
					type: 'dragleave',
					listener: (event) => {
						const state = getState();
						state.enterCount--;
						if (state.isOverWindow && state.enterCount === 0) {
							// Patching the `event` object as it is shared with all event listeners
							// The `event` object is shared with all event listeners for the event
							(event as any)[symbols.isLeavingWindow] = true;
							state.isOverWindow = false;
						}
					}
				}
			],
			// using `capture: true` so that adding event listeners
			// in bubble phase will have the correct symbols
			{ capture: true }
		);

		return function cleanup() {
			unbind();
			states.delete(view);
		};
	});
})();
