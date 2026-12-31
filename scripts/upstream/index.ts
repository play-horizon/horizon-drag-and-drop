/**
 * Takes the original library's changes, run as `node scripts/upstream/index.ts <repository> <commit>
 * <report>` (by `.github/workflows/upstream.yml` every week): it applies them to the repository, up
 * to the commit, and writes the text of the pull request in the report. When nothing concerns us, it
 * writes no report.
 * @module
 */
import { writeFileSync } from 'node:fs';

import { describeChanges } from './report.ts';
import { takeChanges } from './take-changes.ts';

const [repository, commit, report] = process.argv.slice(2);
if (repository === undefined || commit === undefined || report === undefined) {
	throw new Error('Usage: node scripts/upstream/index.ts <repository> <commit> <report>');
}
const taken = takeChanges(repository, commit);
if (taken === undefined) {
	console.log('Nothing changed in the parts this library comes from.');
} else {
	writeFileSync(report, describeChanges(taken));
	console.log(`Took the changes up to ${taken.after}.`);
}
