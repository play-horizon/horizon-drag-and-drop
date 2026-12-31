/**
 * Applies to a copy of this repository what changed in the original library since the commit NOTICE
 * names: each changed file is merged in the one of ours that comes from it (`places.json`), and a
 * change with no such file is saved as a patch, to place by hand. It reads the original's files and
 * runs none of them.
 * @module
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { git } from './git.ts';
import { bringNearer, merge, type Places } from './merge.ts';
import { moveOrigin, readCommit } from './notice.ts';

const root = path.resolve(import.meta.dirname, '..', '..');

/** Where the changes to place by hand are saved. The unit tests fail while it holds one. */
export const toPlace = 'scripts/upstream/to-place';

/** What we watch in the folder of each package: the rest is documentation, examples and builds. */
const watched = ['src', '__tests__/unit', 'LICENSE.md'];

export interface Commit {
	readonly hash: string;
	readonly day: string;
}

/** A change of a file of the original, and our file it went to. */
export interface Change {
	readonly from: string;
	readonly to: string;
}

export interface TakenChanges {
	readonly before: string;
	readonly after: string;
	readonly commits: readonly Commit[];
	readonly merged: readonly Change[];
	readonly conflicts: readonly Change[];
	readonly toPlace: readonly Change[];
	/** The entries added to the changelogs of the original. */
	readonly changelog: string;
}

/**
 * Applies the changes to the repository at `directory`, which holds the original's commits too, up
 * to its commit `head`. Gives `undefined`, and writes nothing, when none of them concerns us.
 *
 * @throws When the commit NOTICE names isn't in the history of `head`, or a part we watch is gone.
 */
export function takeChanges(directory: string, head: string): TakenChanges | undefined {
	const read = (file: string) => readFileSync(path.join(directory, file), 'utf8');
	const write = (file: string, text: string) => {
		mkdirSync(path.dirname(path.join(directory, file)), { recursive: true });
		writeFileSync(path.join(directory, file), text);
	};
	const notice = read('NOTICE');
	const places = JSON.parse(read('scripts/upstream/places.json')) as Places;
	const packages = listPackages(places);
	const before = readCommit(notice);
	const after = git(directory, ['rev-parse', `${head}^{commit}`]).trim();
	git(directory, ['merge-base', '--is-ancestor', before, after]);
	const parts = packages.flatMap((folder) => watched.map((part) => `${folder}/${part}`));
	// a package can have no unit tests, but a part that was there and is gone has moved
	const known = git(directory, ['ls-tree', '--name-only', before, '--', ...parts]).trim();
	for (const part of known.split('\n')) {
		git(directory, ['cat-file', '-e', `${after}:${part}`]);
	}

	const diff = (options: readonly string[], files: readonly string[]) =>
		git(directory, ['diff', '--no-renames', ...options, before, after, '--', ...files]);
	const listChanged = (kinds: string) =>
		diff(['--name-only', '-z', `--diff-filter=${kinds}`], parts)
			.split('\0')
			.filter((file) => file !== '');

	const merged: Change[] = [];
	const conflicts: Change[] = [];
	const patches: Change[] = [];
	const savePatch = (from: string) => {
		const to = `${toPlace}/${after.slice(0, 7)}/${from}.patch`;
		write(to, diff(['--binary'], [from]));
		patches.push({ from, to });
	};
	for (const version of readVersions(directory, before, after, listChanged('M'), places)) {
		if (version.before === version.after) {
			continue;
		}
		const from = version.file;
		const to = places[from];
		if (to === undefined) {
			savePatch(from);
			continue;
		}
		const ours = read(to);
		const { text, hasConflict } = merge(ours, version.before, version.after, after.slice(0, 7));
		if (text !== ours) {
			write(to, text);
			(hasConflict ? conflicts : merged).push({ from, to });
		}
	}
	listChanged('ADT').forEach(savePatch);

	const taken = [...merged, ...conflicts, ...patches].map(({ from }) => from);
	if (taken.length === 0) {
		return undefined;
	}
	const day = git(directory, ['show', '-s', '--format=%cs', after]).trim();
	const readVersion = (folder: string) =>
		(JSON.parse(git(directory, ['show', `${after}:${folder}/package.json`])) as { version: string })
			.version;
	write('NOTICE', moveOrigin(notice, after, day, readVersion));

	const log = git(directory, ['log', '--format=%H %cs', `${before}..${after}`, '--', ...taken]);
	const changelog = diff(
		['--unified=0'],
		packages.map((folder) => `${folder}/CHANGELOG.md`)
	);
	return {
		before,
		after,
		commits: log
			.trim()
			.split('\n')
			.map((line) => ({ hash: line.slice(0, 40), day: line.slice(41) })),
		merged,
		conflicts,
		toPlace: patches,
		changelog: changelog
			.split('\n')
			.filter((line) => line.startsWith('+') && !line.startsWith('+++'))
			.map((line) => line.slice(1))
			.join('\n')
			.trim()
	};
}

/** The folders of the packages that the files we have a version of are in. */
export function listPackages(places: Places): string[] {
	return [...new Set(Object.keys(places).map((file) => file.split('/', 2).join('/')))];
}

interface Versions {
	readonly file: string;
	readonly before: string;
	readonly after: string;
}

/** Both versions of each file, brought nearer to our files: with their imports and our format. */
function readVersions(
	directory: string,
	before: string,
	after: string,
	files: readonly string[],
	places: Places
): Versions[] {
	const formatted = mkdtempSync(path.join(tmpdir(), 'upstream-'));
	try {
		const paths = files.map((file) => ({
			file,
			before: path.join(formatted, 'before', file),
			after: path.join(formatted, 'after', file)
		}));
		for (const { file, ...versions } of paths) {
			for (const [commit, version] of [
				[before, versions.before],
				[after, versions.after]
			] as const) {
				mkdirSync(path.dirname(version), { recursive: true });
				const source = git(directory, ['show', `${commit}:${file}`]);
				writeFileSync(version, bringNearer(source, file, places));
			}
		}
		execFileSync(
			path.join(root, 'node_modules/.bin/oxfmt'),
			['--config', path.join(root, '.oxfmtrc.json'), '--no-error-on-unmatched-pattern', formatted],
			{ stdio: ['ignore', 'ignore', 'pipe'] }
		);
		return paths.map(({ file, ...versions }) => ({
			file,
			before: readFileSync(versions.before, 'utf8'),
			after: readFileSync(versions.after, 'utf8')
		}));
	} finally {
		rmSync(formatted, { recursive: true });
	}
}
