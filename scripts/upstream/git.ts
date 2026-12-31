/**
 * Runs git in a repository.
 * @module
 */
import { spawnSync } from 'node:child_process';

/**
 * What git printed.
 *
 * @throws When git fails, with what it said.
 */
export function git(directory: string, args: readonly string[]): string {
	const result = spawnSync('git', ['-C', directory, ...args], {
		encoding: 'utf8',
		maxBuffer: 256 * 1024 * 1024
	});
	if (result.status !== 0) {
		throw new Error(`git ${args.join(' ')} failed: ${result.error?.message ?? result.stderr}`);
	}
	return result.stdout;
}
