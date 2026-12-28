import type { Page } from '@playwright/test'

export const turnstile = {
  secret: 'e2e-tests-only',
  verifyUrl: 'http://localhost:3101/siteverify',
}

/** What Cloudflare says about a person who sends the form of this site. */
export const person = JSON.stringify({ success: true, action: 'booking', hostname: 'localhost' })

/** Replaces the script of Cloudflare. Without a token it behaves as if the check has failed. */
export async function playTurnstile(page: Page, token?: string): Promise<void> {
  const body = `
    let options
    window.turnstile = {
      render: (_, given) => { options = given; return 'widget' },
      execute: () => ${token ? `options.callback(${JSON.stringify(token)})` : "options['error-callback']()"},
      reset() {},
      remove() {},
    }`
  await page.route('https://challenges.cloudflare.com/**', (route) =>
    route.fulfill({ contentType: 'text/javascript', body }),
  )
}
