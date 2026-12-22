import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: [
      {
        resolve: { tsconfigPaths: true },
        test: { name: 'unit', environment: 'node', include: ['tests/unit/**/*.test.ts'] },
      },
      {
        resolve: { tsconfigPaths: true },
        test: {
          name: 'int',
          // The Payload config starts wrangler and esbuild, which do not work under jsdom.
          environment: 'node',
          include: ['tests/int/**/*.test.ts'],
          globalSetup: ['tests/int/global-setup.ts'],
          env: {
            LOCAL_STATE_DIR: '.wrangler/state-int',
            PAYLOAD_SECRET: 'integration-tests-only',
            SERVER_URL: 'http://localhost:3000',
          },
          // Every file starts its own Miniflare on the same SQLite file; in parallel they lock it.
          fileParallelism: false,
          hookTimeout: 30_000,
        },
      },
    ],
  },
})
