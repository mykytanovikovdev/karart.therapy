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
      render: (container, given) => {
        options = given
        if (given['response-field'] !== false) {
          container.innerHTML = '<input type="hidden" name="cf-turnstile-response">'
        }
        return 'widget'
      },
      execute: () => {
        const input = document.querySelector('[name="cf-turnstile-response"]')
        if (input) input.value = Math.random()
        ${token ? `options.callback(${JSON.stringify(token)})` : "options['error-callback']()"}
      },
      reset() {},
      remove: () => { window.removedChecks = (window.removedChecks ?? 0) + 1 },
    }`
  await page.route('https://challenges.cloudflare.com/**', (route) =>
    route.fulfill({ contentType: 'text/javascript', body }),
  )
}
