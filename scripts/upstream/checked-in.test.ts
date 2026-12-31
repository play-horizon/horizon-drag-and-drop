/**
 * Unit tests of what this repository says of the original: where its files are here, the commit NOTICE
 * names, and that no change of it is left to place.
 * @module
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';

import type { Places } from './merge.ts';
import { readPackages } from './notice.ts';
import { listPackages, toPlace } from './take-changes.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

const places = JSON.parse(read('scripts/upstream/places.json')) as Places;

test('each place of a file of the original is one of our files', () => {
	const missing = Object.values(places).filter((place) => !existsSync(path.join(root, place)));

	expect(missing).toEqual([]);
});

test('NOTICE lists the packages of the original that our files come from', () => {
	expect(readPackages(read('NOTICE'))).toEqual(listPackages(places));
});

test('no conflict with the original is left in our files', () => {
	// in a comment, the markers would pass every other check
	const conflicting = Object.values(places).filter((place) =>
		/^(?:<{7} ours$|\|{7} the original before$|={7}$|>{7} the original at )/m.test(read(place))
	);

	expect(conflicting).toEqual([]);
});

test('no change of the original is left to place by hand', () => {
	expect(existsSync(path.join(root, toPlace)), `place the patches of ${toPlace}`).toBe(false);
});
