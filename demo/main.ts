/**
 * The demo's page: starts each example in the elements of index.html.
 * @module
 */
import { autoScrollWindowForElements } from '../src/auto-scroll/element.ts';
import { receiveFiles } from './files.ts';
import { findElement } from './find-element.ts';
import { makeSortable } from './lists.ts';
import { openInWindow } from './second-window.ts';
import { chooseTheme } from './theme.ts';
import { showTree } from './tree-view.ts';

makeSortable([
	{
		name: 'List',
		element: findElement('list'),
		items: ['Apples', 'Bananas', 'Cherries', 'Grapes', 'Oranges']
	}
]);

showTree(findElement('tree'), [
	{ name: 'Documents', children: [{ name: 'Letters' }, { name: 'Receipts' }] },
	{
		name: 'Photos',
		children: [{ name: 'Holidays', children: [{ name: 'Beach' }] }, { name: 'Garden' }]
	},
	{ name: 'Music' }
]);

const renderColumns = makeSortable([
	{
		name: 'To do',
		element: findElement('to-do'),
		items: [
			'Buy paint',
			'Call the plumber',
			'Water the plants',
			'Wash the car',
			'Post the letters',
			'Clean the windows',
			'Sort the books',
			'Mend the fence',
			'Bake bread',
			'Charge the camera'
		]
	},
	{ name: 'Done', element: findElement('done'), items: ['Fix the door'] }
]);
const panel = findElement('panel');
openInWindow(panel, renderColumns);
chooseTheme(panel);

receiveFiles();
autoScrollWindowForElements();
