/**
 * Unit tests of report.ts: what the text of the pull request says of what was taken.
 * @module
 */
import { expect, test } from 'vitest';

import { describeChanges } from './report.ts';

const before = 'a'.repeat(40);
const after = 'b'.repeat(40);

test('the text lists each change by what is left to do with it', () => {
	const text = describeChanges({
		before,
		after,
		commits: [{ hash: after, day: '2027-01-04' }],
		merged: [{ from: 'packages/core/src/util/add.ts', to: 'src/add.ts' }],
		conflicts: [{ from: 'packages/core/src/one.ts', to: 'src/one.ts' }],
		toPlace: [{ from: 'packages/core/src/two.ts', to: 'two.ts.patch' }],
		changelog: ''
	});

	expect(text).toContain('## Conflicts\n\n- `src/one.ts`, from `packages/core/src/one.ts`\n');
	expect(text).toContain(
		'## To place by hand\n\n- `two.ts.patch`, from `packages/core/src/two.ts`\n'
	);
	expect(text).toContain(
		'## Applied cleanly\n\n<details><summary>Files: 1</summary>\n\n- `src/add.ts`, from `packages/core/src/util/add.ts`\n'
	);
	expect(text).toContain(
		`- [\`bbbbbbb\`](https://github.com/atlassian/pragmatic-drag-and-drop/commit/${after}), 2027-01-04`
	);
	expect(text).toContain('- Settle the conflicts');
	expect(text).toContain('- Place by hand');
	expect(text).not.toContain('changelog');
});

test('nothing is left to settle nor to place when all applied cleanly', () => {
	const text = describeChanges({
		before,
		after,
		commits: [{ hash: after, day: '2027-01-04' }],
		merged: [{ from: 'packages/core/src/util/add.ts', to: 'src/add.ts' }],
		conflicts: [],
		toPlace: [],
		changelog: ''
	});

	expect(text).not.toContain('onflicts');
	expect(text).not.toContain('by hand');
});

test("the changelog can't leave its block of code", () => {
	const text = describeChanges({
		before,
		after,
		commits: [],
		merged: [],
		conflicts: [],
		toPlace: [],
		changelog: '- Thanks @someone\n```\n- See #1'
	});

	expect(text).toContain('\n````md\n- Thanks @someone\n```\n- See #1\n````');
});
