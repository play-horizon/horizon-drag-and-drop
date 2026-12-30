/**
 * Playwright configuration: the browser tests (`tests/browser`), of the built package (`dist`), in
 * the three browser engines.
 * @module
 */
import { defineConfig } from '@playwright/test';

export default defineConfig({
	testDir: 'tests/browser',
	// far more than a test takes, for a loaded machine: each step waits for what it expects
	timeout: 60_000,
	fullyParallel: true,
	forbidOnly: Boolean(process.env.CI),
	reporter: process.env.CI ? 'github' : 'list',
	projects: [
		{ name: 'chromium', use: { browserName: 'chromium' } },
		{ name: 'firefox', use: { browserName: 'firefox' } },
		{ name: 'webkit', use: { browserName: 'webkit' } }
	],
	// each worker has a screen and a browser of its own
	workers: 3
});
