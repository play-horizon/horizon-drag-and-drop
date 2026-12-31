/**
 * Unit tests of take-changes.ts, on a small repository made for each test: the original's history,
 * and our copy of its files, moved and edited.
 * @module
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { git } from './git.ts';
import { takeChanges } from './take-changes.ts';

// Each test waits for tens of git processes and the formatter, as long as the machine takes: over 10
// seconds when it is busy, under one when it isn't.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

const header = `/**
 * Adds.
 * @module
 */
`;

const notice = (commit: string, day: string, version: string) =>
	`It holds what changed there up to commit ${commit}\n(${day}), which holds:\n\n    @atlaskit/pragmatic-drag-and-drop ${version}\n\nThe end.\n`;

const original = {
	'yarn.lock': 'one\n',
	'packages/core/package.json': '{ "version": "1.0.0" }',
	'packages/core/CHANGELOG.md': '# Core\n\n## 1.0.0\n',
	'packages/core/LICENSE.md': 'A licence\n',
	'packages/core/__tests__/unit/add.spec.ts': "jest.fn();\n\nit('adds', () => {});\n",
	'packages/core/src/util/add.ts': `import { one } from '../one';

export function add(value: number) {
  return value + one;
}

export function remove(value: number) {
  return value - one;
}
`,
	'packages/core/src/one.ts': 'export const one = 1;\n',
	'packages/core/src/shim.ts': "export { one } from './one';\n"
};

const ours = {
	'scripts/upstream/places.json': JSON.stringify({
		'packages/core/__tests__/unit/add.spec.ts': 'tests/unit/add.test.ts',
		'packages/core/src/util/add.ts': 'src/add.ts',
		'packages/core/src/one.ts': 'src/numbers/one.ts'
	}),
	'tests/unit/add.test.ts': `${header}vi.fn();\n\nit('adds', () => {});\n`,
	'src/add.ts': `${header}import { one } from './numbers/one.ts';

export function add(value: number) {
	return value + one;
}

export function remove(value: number) {
	return value - one;
}
`,
	'src/numbers/one.ts': 'export const one = 11;\n'
};

let repository: string;
let start: string;

function write(files: Record<string, string>): void {
	for (const [file, text] of Object.entries(files)) {
		mkdirSync(path.dirname(path.join(repository, file)), { recursive: true });
		writeFileSync(path.join(repository, file), text);
	}
}

/** Commits files on the original's branch, and gives the commit; ours are left in the folder. */
function changeOriginal(files: Record<string, string>, removed: string[] = []): string {
	git(repository, ['switch', '--quiet', 'original']);
	write(files);
	const day = {
		GIT_AUTHOR_DATE: '2027-01-04T12:00:00Z',
		GIT_COMMITTER_DATE: '2027-01-04T12:00:00Z'
	};
	Object.assign(process.env, day);
	git(repository, ['rm', '--quiet', '--ignore-unmatch', 'nothing', ...removed]);
	git(repository, ['add', ...Object.keys(files)]);
	git(repository, ['commit', '--quiet', '--message', 'Synchronise latest changes']);
	git(repository, ['switch', '--quiet', 'main']);
	return git(repository, ['rev-parse', 'original']).trim();
}

const read = (file: string) => readFileSync(path.join(repository, file), 'utf8');

beforeEach(() => {
	repository = mkdtempSync(path.join(tmpdir(), 'original-'));
	git(repository, ['init', '--quiet', '--initial-branch', 'original']);
	git(repository, ['config', 'user.name', 'Test']);
	git(repository, ['config', 'user.email', 'test@example.com']);
	write(original);
	git(repository, ['add', '--all']);
	git(repository, ['commit', '--quiet', '--message', 'Start']);
	start = git(repository, ['rev-parse', 'HEAD']).trim();
	git(repository, ['switch', '--quiet', '--create', 'main']);
	git(repository, ['rm', '--quiet', '-r', '.']);
	write({ ...ours, NOTICE: notice(start, '30 December 2026', '1.0.0') });
	git(repository, ['add', '--all']);
	git(repository, ['commit', '--quiet', '--message', 'Our copy']);
});

afterEach(() => {
	rmSync(repository, { recursive: true });
	delete process.env['GIT_AUTHOR_DATE'];
	delete process.env['GIT_COMMITTER_DATE'];
});

test('a change goes to our file, whatever its place, its header, its format and its imports', () => {
	const after = changeOriginal({
		'packages/core/package.json': '{ "version": "1.1.0" }',
		'packages/core/CHANGELOG.md': '# Core\n\n## 1.1.0\n\n- Removes twice.\n\n## 1.0.0\n',
		'packages/core/src/util/add.ts': original['packages/core/src/util/add.ts'].replace(
			'return value - one;',
			'return value - 2 * one;'
		),
		'packages/core/__tests__/unit/add.spec.ts': "jest.fn();\n\nit('adds one', () => {});\n"
	});

	expect(takeChanges(repository, 'original')).toEqual({
		before: start,
		after,
		commits: [{ hash: after, day: '2027-01-04' }],
		merged: [
			{ from: 'packages/core/__tests__/unit/add.spec.ts', to: 'tests/unit/add.test.ts' },
			{ from: 'packages/core/src/util/add.ts', to: 'src/add.ts' }
		],
		conflicts: [],
		toPlace: [],
		changelog: '## 1.1.0\n\n- Removes twice.'
	});
	expect(read('src/add.ts')).toBe(`${header}import { one } from './numbers/one.ts';

export function add(value: number) {
	return value + one;
}

export function remove(value: number) {
	return value - 2 * one;
}
`);
	expect(read('tests/unit/add.test.ts')).toBe(`${header}vi.fn();\n\nit('adds one', () => {});\n`);
	expect(read('NOTICE')).toBe(notice(after, '4 January 2027', '1.1.0'));
});

test('a conflict stays in our file, between markers', () => {
	const after = changeOriginal({ 'packages/core/src/one.ts': 'export const one = 1.5;\n' });

	expect(takeChanges(repository, 'original')).toMatchObject({
		merged: [],
		conflicts: [{ from: 'packages/core/src/one.ts', to: 'src/numbers/one.ts' }]
	});
	expect(read('src/numbers/one.ts')).toBe(`<<<<<<< ours
export const one = 11;
||||||| the original before
export const one = 1;
=======
export const one = 1.5;
>>>>>>> the original at ${after.slice(0, 7)}
`);
});

test('a new file, a removed one, one we have no version of and a licence are saved as patches', () => {
	const after = changeOriginal(
		{
			'packages/core/LICENSE.md': 'Another licence\n',
			'packages/core/src/shim.ts': "export { one, two } from './one';\n",
			'packages/core/src/two.ts': 'export const two = 2;\n'
		},
		['packages/core/src/util/add.ts']
	);
	const folder = `scripts/upstream/to-place/${after.slice(0, 7)}`;

	expect(takeChanges(repository, 'original')).toMatchObject({
		merged: [],
		conflicts: [],
		toPlace: [
			'packages/core/src/shim.ts',
			'packages/core/LICENSE.md',
			'packages/core/src/two.ts',
			'packages/core/src/util/add.ts'
		]
			.map((from) => ({ from, to: `${folder}/${from}.patch` }))
			.toSorted((left, right) => left.from.localeCompare(right.from))
	});
	expect(read(`${folder}/packages/core/src/two.ts.patch`)).toContain('+export const two = 2;');
	expect(read(`${folder}/packages/core/src/util/add.ts.patch`)).toContain('-  return value + one;');
	expect(read('src/add.ts')).toBe(ours['src/add.ts']);
});

test('nothing is written for a change of dependencies, versions, format or linter comments', () => {
	changeOriginal({
		'yarn.lock': 'two\n',
		'packages/core/package.json': '{ "version": "1.0.1" }',
		'packages/core/CHANGELOG.md': '# Core\n\n## 1.0.1\n\n- Updated dependencies.\n\n## 1.0.0\n',
		'packages/core/src/one.ts': '// eslint-disable-next-line a-rule\nexport const one = 1\n'
	});

	expect(takeChanges(repository, 'original')).toBeUndefined();
	expect(git(repository, ['status', '--porcelain'])).toBe('');
});

test('a change we already have is left out', () => {
	changeOriginal({ 'packages/core/src/one.ts': 'export const one = 11;\n' });

	expect(takeChanges(repository, 'original')).toBeUndefined();
});

test('the next time, only what changed since is taken', () => {
	const first = changeOriginal({ 'packages/core/src/two.ts': 'export const two = 2;\n' });
	takeChanges(repository, 'original');
	git(repository, ['add', '--all']);
	git(repository, ['commit', '--quiet', '--message', 'The first changes']);
	const second = changeOriginal({
		'packages/core/src/util/add.ts': original['packages/core/src/util/add.ts'].replace(
			'value + one',
			'one + value'
		)
	});

	expect(takeChanges(repository, 'original')).toMatchObject({
		before: first,
		after: second,
		commits: [{ hash: second }],
		merged: [{ to: 'src/add.ts' }],
		toPlace: []
	});
	expect(read('src/add.ts')).toContain('return one + value;');
	const patch = `scripts/upstream/to-place/${first.slice(0, 7)}/packages/core/src/two.ts.patch`;
	expect(existsSync(path.join(repository, patch))).toBe(true);
});

test('a change after a line that a comment for the linter starts is taken', () => {
	const line =
		'/* eslint-disable a-rule */ export const one = 1;\n\nexport const two = 2;\n/* two */\n';
	start = changeOriginal({ 'packages/core/src/one.ts': line });
	changeOriginal({ 'packages/core/src/one.ts': line.replace('two = 2', 'two = 3') });
	write({
		NOTICE: notice(start, '4 January 2027', '1.0.0'),
		'src/numbers/one.ts': 'export const one = 1;\n\nexport const two = 2;\n/* two */\n'
	});

	takeChanges(repository, 'original');

	expect(read('src/numbers/one.ts')).toBe(
		'export const one = 1;\n\nexport const two = 3;\n/* two */\n'
	);
});

test('a package without unit tests can be followed', () => {
	start = changeOriginal({
		'packages/scroll/package.json': '{ "version": "2.0.0" }',
		'packages/scroll/CHANGELOG.md': '# Scroll\n',
		'packages/scroll/LICENSE.md': 'A licence\n',
		'packages/scroll/src/speed.ts': 'export const speed = 1;\n'
	});
	changeOriginal({ 'packages/scroll/src/speed.ts': 'export const speed = 2;\n' });
	write({
		NOTICE: notice(start, '4 January 2027', '1.0.0'),
		'scripts/upstream/places.json': '{ "packages/scroll/src/speed.ts": "src/scroll/speed.ts" }',
		'src/scroll/speed.ts': 'export const speed = 1;\n'
	});

	takeChanges(repository, 'original');

	expect(read('src/scroll/speed.ts')).toBe('export const speed = 2;\n');
});

test('a history without the commit NOTICE names, or without a part we watch, is refused', () => {
	const removed = changeOriginal({}, ['packages/core/LICENSE.md']);
	expect(() => takeChanges(repository, removed)).toThrow('packages/core/LICENSE.md');

	expect(() => takeChanges(repository, `${start}^{tree}`)).toThrow('rev-parse');
	write({
		NOTICE: notice(git(repository, ['rev-parse', 'main']).trim(), '1 January 2027', '1.0.0')
	});
	expect(() => takeChanges(repository, 'original')).toThrow('merge-base --is-ancestor');
});
