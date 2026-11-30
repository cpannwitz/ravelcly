import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/*/src/**/*.test.ts'],
    globalSetup: ['packages/db/src/test-global-setup.ts'],
    fileParallelism: false, // tests share one Postgres database
  },
});
