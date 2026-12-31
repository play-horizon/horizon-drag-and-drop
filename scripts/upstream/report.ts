/**
 * The text of the pull request that brings upstream's changes: what was taken, and what is left
 * to a person.
 * @module
 */
import type { Change, TakenChanges } from './take-changes.ts';

const upstream = 'https://github.com/atlassian/pragmatic-drag-and-drop';

/** GitHub refuses a longer text than 65,536 characters. */
const maxLength = 65_000;

export function describeChanges(taken: TakenChanges): string {
	const text = writeSections(taken);
	return text.length <= maxLength
		? text
		: `${text.slice(0, maxLength)}\n\nThe rest is too long for GitHub: the link at the top shows everything.\n`;
}

function writeSections(taken: TakenChanges): string {
	const { before, after, commits, merged, conflicts, toApply, changelog } = taken;
	return [
		`What changed in the parts of [Pragmatic drag and drop](${upstream}) this library comes from, up to ${linkCommit(after)} ([everything since the last time](${upstream}/compare/${before}...${after})). A script took it: nobody has read it yet.`,
		'## What is left to do',
		[
			...(conflicts.length > 0
				? [
						"- Resolve the conflicts: git's markers are in the files, and the checks fail until then."
					]
				: []),
			...(toApply.length > 0
				? [
						'- Apply by hand what each patch holds, or decide that we leave it out, then delete the patch: the checks fail until then.'
					]
				: []),
			'- Read the change, then start the checks with "Approve workflows to run".',
			'- Say in the README what no longer differs from upstream, or differs now.'
		].join('\n'),
		...listFiles('Conflicts', conflicts),
		...listFiles('To apply by hand', toApply),
		...(merged.length === 0
			? []
			: [
					'## Applied cleanly',
					`<details><summary>Files: ${merged.length}</summary>`,
					listChanges(merged),
					'</details>'
				]),
		"## Upstream's commits",
		commits.map(({ hash, day }) => `- ${linkCommit(hash)}, ${day}`).join('\n'),
		...(changelog === '' ? [] : ["## Upstream's changelog", quote(changelog)])
	].join('\n\n');
}

function linkCommit(hash: string): string {
	return `[\`${hash.slice(0, 7)}\`](${upstream}/commit/${hash})`;
}

function listFiles(title: string, changes: readonly Change[]): string[] {
	return changes.length === 0 ? [] : [`## ${title}`, listChanges(changes)];
}

function listChanges(changes: readonly Change[]): string {
	return quote(changes.map(({ from, to }) => `${to}\n  from ${from}`).join('\n'));
}

/** A block of code, where GitHub reads no mention and no link, whatever the text holds. */
function quote(text: string): string {
	const longest = Math.max(2, ...(text.match(/`+/g) ?? []).map((run) => run.length));
	const fence = '`'.repeat(longest + 1);
	return `${fence}\n${text}\n${fence}`;
}
