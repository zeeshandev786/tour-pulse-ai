import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    hookTimeout: 300_000,
    testTimeout: 15_000,
    setupFiles: ['./test/setup.ts'],
    // Run test files one at a time (separate processes) so each file gets its own
    // Mongoose connection and model registry — avoids OverwriteModelError when
    // using a shared database (TEST_MONGODB_URI / Atlas).
    // mongodb-memory-server mode is also safe with maxForks: 1.
    pool: 'forks',
    poolOptions: {
      forks: {
        maxForks: 1,
        minForks: 1,
      },
    },
  },
});
