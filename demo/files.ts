/**
 * Lists the files dropped on the page's zone from another application, or chosen with its button.
 * @module
 */
import {
	containsFiles,
	dropTargetForExternal,
	getFiles,
	monitorForExternal
} from '../src/external/index.ts';
import { preventUnhandled } from '../src/index.ts';
import { findElement } from './find-element.ts';

export function receiveFiles(): void {
	const zone = findElement('drop-zone');
	const input = findElement('chosen') as HTMLInputElement;

	dropTargetForExternal({
		element: zone,
		canDrop: containsFiles,
		onDragEnter: () => zone.classList.add('over'),
		onDragLeave: () => zone.classList.remove('over'),
		onDrop({ source }) {
			zone.classList.remove('over');
			showFiles(getFiles({ source }));
		}
	});
	// a file dropped beside the zone would replace the page
	monitorForExternal({
		canMonitor: containsFiles,
		onDragStart: () => preventUnhandled.start(),
		onDrop: () => preventUnhandled.stop()
	});
	findElement('choose').addEventListener('click', () => input.click());
	input.addEventListener('change', () => {
		showFiles([...(input.files ?? [])]);
		// so that choosing the same file again is a change
		input.value = '';
	});
}

function showFiles(files: readonly File[]): void {
	const size = new Intl.NumberFormat('en', { style: 'unit', unit: 'byte', unitDisplay: 'long' });
	findElement('files').replaceChildren(
		...files.map((file) => {
			const line = document.createElement('li');
			line.textContent = `${file.name}, ${size.format(file.size)}`;
			return line;
		})
	);
}
