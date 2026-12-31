import { defineConfig, devices } from '@playwright/test'

import { access } from './tests/e2e/access'
import { backup } from './tests/e2e/backup'
import { telegram } from './tests/e2e/telegram'
import { turnstile } from './tests/e2e/turnstile'
import { key } from './tests/backup-storage'
import { admin } from './tests/fixtures'

const port = 3100
const url = `http://localhost:${port}`
const state = '.wrangler/state-e2e'
const secret = 'e2e-tests-only'

// Runs the built Worker in the Cloudflare runtime: `pnpm build:worker` first.
export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  // One server and one database, and SQLite takes one writer at a time.
  workers: 1,
  use: { baseURL: url, trace: 'retain-on-failure' },
  projects: [
    { name: 'phone', use: { ...devices['iPhone 15'], browserName: 'chromium' } },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'] },
      // They open no pages, so the size of the screen changes nothing.
      testIgnore: ['security.spec.ts', 'images.spec.ts', 'addresses.spec.ts'],
    },
  ],
  webServer: [
    { command: 'node tests/e2e/outside-services.ts', url: `${access.issuer}/cdn-cgi/access/certs` },
    {
      command: [
        `rm -rf ${state}`,
        'pnpm migrate',
        `pnpm exec wrangler d1 execute NEXT_TAG_CACHE_D1 --local --persist-to ${state} --file tests/e2e/tag-cache.sql`,
        `pnpm user:create ${admin.email}`,
        'pnpm seed',
        `pnpm exec opennextjs-cloudflare preview -- --local --port ${port} --persist-to ${state}` +
          ` --var PAYLOAD_SECRET:${secret} --var SERVER_URL:${url}` +
          ` --var TURNSTILE_SECRET_KEY:${turnstile.secret} --var TURNSTILE_VERIFY_URL:${turnstile.verifyUrl}` +
          ` --var TELEGRAM_BOT_TOKEN:${telegram.token} --var TELEGRAM_CHAT_ID:${telegram.chatId}` +
          ` --var TELEGRAM_API_URL:${telegram.apiUrl}` +
          ` --var BACKUP_KEY_ID:${key.id} --var BACKUP_KEY:${key.secret}` +
          ` --var BACKUP_AUTHORIZE_URL:${backup.authorizeUrl}` +
          ` --var ZERO_TRUST_TEAM_DOMAIN:${access.issuer} --var ZERO_TRUST_AUD:${access.audience}` +
          ' --show-interactive-dev-session=false --log-level warn',
      ].join(' && '),
      url,
      env: {
        LOCAL_STATE_DIR: `${state}/v3`,
        PAYLOAD_SECRET: secret,
        SERVER_URL: url,
        WRANGLER_HIDE_BANNER: 'true',
        WRANGLER_SEND_METRICS: 'false',
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
})
