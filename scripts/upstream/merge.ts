/**
 * Merges an upstream change in one of our files, which come from upstream but were moved, renamed,
 * reformatted and edited: both upstream versions are first brought nearer to ours, so that only what
 * really changed on both sides conflicts.
 * @module
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

/** Where each upstream file we have a version of is here. */
export type Places = Readonly<Record<string, string>>;

export interface Merged {
	/** The file, with git's markers around each conflict. */
	readonly text: string;
	readonly hasConflict: boolean;
}

/**
 * The source of an upstream file, without the comments for its linter, with Vitest's names for
 * Jest's, and with its imports leading to our files.
 */
export function bringNearer(source: string, file: string, places: Places): string {
	return source
		.replaceAll(
			/^[ \t]*(?:\/\/ eslint-disable.*|\/\* eslint-(?:disable|enable)(?:(?!\*\/)[^])*\*\/)[ \t]*\n/gm,
			''
		)
		.replaceAll(/\bjest\.SpyInstance\b/g, 'MockInstance')
		.replaceAll(/\bjest\./g, 'vi.')
		.replaceAll(/((?:from|import)\s*\(?\s*)'(\.{1,2}\/[^']*)'/g, (statement, start, imported) => {
			const place = placeOf(path.posix.join(path.posix.dirname(file), imported), places);
			const here = places[file];
			if (place === undefined || here === undefined) {
				return statement;
			}
			const specifier = path.posix.relative(path.posix.dirname(here), place);
			return `${start}'${specifier.startsWith('.') ? '' : './'}${specifier}'`;
		});
}

/** Our file for an upstream module, which its imports name without an extension, or by its folder. */
function placeOf(module: string, places: Places): string | undefined {
	const extension = ['.ts', '.tsx', '/index.ts', '/index.tsx'].find(
		(end) => module + end in places
	);
	return extension && places[module + extension];
}

/** The header of our files, which upstream's don't have. */
const headerPattern = /^\/\*\*(?:(?!\*\/)[^])*@module\n \*\/\n/;

/** Merges in `ours` what changed from `before` to `after`, upstream's at the commit `commit`. */
export function merge(ours: string, before: string, after: string, commit: string): Merged {
	const header = headerPattern.exec(ours)?.[0] ?? '';
	const directory = mkdtempSync(path.join(tmpdir(), 'merge-'));
	try {
		const files = Object.entries({ ours: ours.slice(header.length), before, after }).map(
			([name, text]) => {
				const file = path.join(directory, name);
				writeFileSync(file, text);
				return file;
			}
		);
		const labels = ['ours', 'upstream before', `upstream at ${commit}`];
		const result = spawnSync(
			'git',
			['merge-file', '-p', '--zdiff3', ...labels.flatMap((label) => ['-L', label]), ...files],
			{ encoding: 'utf8' }
		);
		// the status is the number of conflicts, up to 127
		if (result.status === null || result.status > 127) {
			throw new Error(`git merge-file failed: ${result.stderr}`);
		}
		return { text: header + result.stdout, hasConflict: result.status > 0 };
	} finally {
		rmSync(directory, { recursive: true });
	}
}
