/**
 * Playwright configuration: the browser tests (`tests/browser`), of the built package (`dist`), in
 * the browser engines of the system they run on.
 * @module
 */
import { defineConfig } from '@playwright/test';

const chromium = { name: 'chromium', use: { browserName: 'chromium' } } as const;
const firefox = { name: 'firefox', use: { browserName: 'firefox' } } as const;
const webkit = { name: 'webkit', use: { browserName: 'webkit' } } as const;

export default defineConfig({
	testDir: 'tests/browser',
	// far more than a test takes, for a loaded machine: each step waits for what it expects
	timeout: 60_000,
	fullyParallel: true,
	forbidOnly: Boolean(process.env.CI),
	reporter: process.env.CI ? 'github' : 'list',
	// Safari doesn't exist on Windows, where Playwright's WebKit starts no drag of the system's
	projects: process.platform === 'win32' ? [chromium, firefox] : [chromium, firefox, webkit],
	// on Linux, each worker has a screen and a browser of its own: elsewhere they would share one
	workers: process.platform === 'linux' ? 3 : 1
});
