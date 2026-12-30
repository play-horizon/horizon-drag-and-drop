/**
 * Vitest configuration: the unit tests of the library (`tests/unit`, in jsdom) and those of the
 * repository's scripts.
 * @module
 */
import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		environment: 'jsdom',
		// one jsdom per worker instead of one per file, with a context of its own for each file
		pool: 'vmThreads',
		include: ['tests/unit/**/*.test.ts', 'scripts/**/*.test.ts'],
		setupFiles: ['tests/unit/setup.ts']
	}
});
