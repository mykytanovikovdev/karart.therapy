import { request as httpRequest } from 'node:http'

import { expect, test } from '@playwright/test'

/** Playwright cannot override the Host header, so this goes through node:http. */
function robotsHeader(baseURL: string, host: string): Promise<string | undefined> {
  return new Promise((resolve, reject) => {
    const req = httpRequest(baseURL, { headers: { host } }, (res) => {
      res.resume()
      const value = res.headers['x-robots-tag']
      resolve(Array.isArray(value) ? value.join(', ') : value)
    })
    req.on('error', reject)
    req.end()
  })
}

test('home page opens in Russian', async ({ page }) => {
  const response = await page.goto('/')

  expect(response?.status()).toBe(200)
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('search engines are kept away from workers.dev only', async ({ baseURL }) => {
  const url = baseURL ?? ''

  expect(await robotsHeader(url, 'site.account.workers.dev')).toBe('noindex, nofollow')
  expect(await robotsHeader(url, 'example.com')).toBeUndefined()
  expect(await robotsHeader(url, 'workers.dev.example.com')).toBeUndefined()
})
