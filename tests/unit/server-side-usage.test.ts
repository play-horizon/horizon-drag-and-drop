// @vitest-environment node
/**
 * Unit tests: server side usage.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

type Manifest = { exports: Record<string, { default: string }> };
const manifest: Manifest = JSON.parse(readFileSync('package.json', 'utf8'));
const entryPoints = Object.values(manifest.exports).map((entry) =>
	entry.default.replace('./dist/', '../../src/').replace(/\.js$/, '.ts')
);

test('there is no page', () => {
	expect(typeof window).toBe('undefined');
	expect(typeof document).toBe('undefined');
});

test.each(entryPoints)('%s can be imported on a server', async (entryPoint) => {
	await expect(import(entryPoint)).resolves.toBeDefined();
});
