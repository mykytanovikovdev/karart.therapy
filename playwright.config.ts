import { defineConfig, devices } from '@playwright/test'

const port = 3100
const env = {
  LOCAL_STATE_DIR: '.wrangler/state-e2e',
  PAYLOAD_SECRET: 'e2e-tests-only',
  SERVER_URL: `http://localhost:${port}`,
}

// Runs against the production build: `pnpm build` first.
export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  // One server and one database, and SQLite takes one writer at a time.
  workers: 1,
  use: { baseURL: env.SERVER_URL, trace: 'retain-on-failure' },
  projects: [
    { name: 'phone', use: { ...devices['iPhone 15'], browserName: 'chromium' } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, dependencies: ['phone'] },
  ],
  webServer: {
    command: `rm -rf ${env.LOCAL_STATE_DIR} && pnpm migrate && pnpm start --port ${port}`,
    url: env.SERVER_URL,
    env,
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
