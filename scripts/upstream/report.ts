/**
 * The text of the pull request that brings the original's changes: what was taken, and what is left
 * to a person.
 * @module
 */
import type { Change, TakenChanges } from './take-changes.ts';

const original = 'https://github.com/atlassian/pragmatic-drag-and-drop';

/** GitHub refuses a longer text than 65,536 characters. */
const maxLength = 65_000;

export function describeChanges(taken: TakenChanges): string {
	const text = writeSections(taken);
	return text.length <= maxLength
		? text
		: `${text.slice(0, maxLength)}\n\nThe rest is too long for GitHub: the link at the top shows everything.\n`;
}

function writeSections(taken: TakenChanges): string {
	const { before, after, commits, merged, conflicts, toPlace, changelog } = taken;
	return [
		`What changed in the parts of [Pragmatic drag and drop](${original}) this library comes from, up to ${linkCommit(after)} ([everything since the last time](${original}/compare/${before}...${after})). A script took it: nobody has read it yet.`,
		'## What is left to do',
		[
			...(conflicts.length > 0
				? [
						"- Settle the conflicts: git's markers are in the files, and the checks fail until then."
					]
				: []),
			...(toPlace.length > 0
				? [
						'- Place by hand what each patch holds, or decide that we leave it out, then delete the patch: the checks fail until then.'
					]
				: []),
			'- Read the change, then start the checks with "Approve workflows to run".',
			'- Say in the README what no longer differs from the original, or differs now.'
		].join('\n'),
		...listFiles('Conflicts', conflicts),
		...listFiles('To place by hand', toPlace),
		...(merged.length === 0
			? []
			: [
					'## Applied cleanly',
					`<details><summary>Files: ${merged.length}</summary>`,
					listChanges(merged),
					'</details>'
				]),
		"## The original's commits",
		commits.map(({ hash, day }) => `- ${linkCommit(hash)}, ${day}`).join('\n'),
		...(changelog === '' ? [] : ["## The original's changelog", quote(changelog)])
	].join('\n\n');
}

function linkCommit(hash: string): string {
	return `[\`${hash.slice(0, 7)}\`](${original}/commit/${hash})`;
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
