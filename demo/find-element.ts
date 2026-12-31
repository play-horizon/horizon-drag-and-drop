/**
 * Finds the elements of index.html.
 * @module
 */

/** @throws When the page has no such element. */
export function findElement(id: string): HTMLElement {
	const element = document.getElementById(id);
	if (!element) {
		throw new Error(`The page has no element with the id "${id}".`);
	}
	return element;
}
