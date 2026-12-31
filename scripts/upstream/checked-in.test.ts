/**
 * Unit tests of what this repository says of upstream: where its files are here, the packages NOTICE
 * lists, and that none of its changes is left to apply.
 * @module
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';

import type { Places } from './merge.ts';
import { readPackages } from './notice.ts';
import { listPackages, toApply } from './take-changes.ts';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

const places = JSON.parse(read('scripts/upstream/places.json')) as Places;

test('the place of each upstream file is one of our files', () => {
	const missing = Object.values(places).filter((place) => !existsSync(path.join(root, place)));

	expect(missing).toEqual([]);
});

test('NOTICE lists the upstream packages that our files come from', () => {
	expect(readPackages(read('NOTICE'))).toEqual(listPackages(places));
});

test('no conflict with upstream is left in our files', () => {
	// in a comment, the markers would pass every other check
	const conflicting = Object.values(places).filter((place) =>
		/^(?:<{7} ours$|\|{7} upstream before$|={7}$|>{7} upstream at )/m.test(read(place))
	);

	expect(conflicting).toEqual([]);
});

test('no upstream change is left to apply by hand', () => {
	expect(existsSync(path.join(root, toApply)), `apply the patches of ${toApply}`).toBe(false);
});
