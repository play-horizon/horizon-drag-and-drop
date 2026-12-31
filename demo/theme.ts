/**
 * The choice of the theme: the system's, light or dark.
 * @module
 */
import { findElement } from './find-element.ts';

/** @param panel The part of the page that can be in another window, whose theme changes too. */
export function chooseTheme(panel: HTMLElement): void {
	const select = findElement('theme') as HTMLSelectElement;
	select.addEventListener('change', () => {
		for (const { documentElement } of [document, panel.ownerDocument]) {
			documentElement.dataset['theme'] = select.value;
		}
	});
}
