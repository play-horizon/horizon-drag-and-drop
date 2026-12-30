/**
 * The warning for a drag event that isn't a real one.
 * @module
 */
/** Says, outside production, that a drag event without a `dataTransfer` was ignored. */
export function warnAboutMissingDataTransfer(): void {
	if (process.env.NODE_ENV !== 'production') {
		console.warn(
			'A drag event without a `dataTransfer` was ignored. In a unit test, polyfill `DragEvent`; ' +
				'in a browser test, dispatch real drag events. ' +
				'See https://github.com/play-horizon/horizon-drag-and-drop#testing'
		);
	}
}
