import { request as httpRequest, type IncomingMessage } from 'node:http'

import { expect, test } from '@playwright/test'

import { admin } from '../fixtures'

import { accessHeaders } from './access'

/** Playwright cannot override the Host header, so this goes through node:http. */
function open(
  baseURL: string | undefined,
  headers: Record<string, string>,
): Promise<IncomingMessage> {
  return new Promise((resolve, reject) => {
    const req = httpRequest(baseURL ?? '', { headers }, (response) => {
      response.resume()
      resolve(response)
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

test('workers.dev opens only through Cloudflare Access and is not indexed', async ({
  baseURL,
  request,
}) => {
  const host = 'site.account.workers.dev'
  expect((await open(baseURL, { host })).statusCode).toBe(403)

  const allowed = await open(baseURL, { host, ...(await accessHeaders(request, admin.email)) })
  expect(allowed.statusCode).toBe(200)
  expect(allowed.headers['x-robots-tag']).toBe('noindex, nofollow')
})

test('other addresses can be indexed', async ({ baseURL }) => {
  for (const host of ['example.com', 'site.workers.dev.example.com']) {
    const response = await open(baseURL, { host })
    expect(response.statusCode).toBe(200)
    expect(response.headers['x-robots-tag']).toBeUndefined()
  }
})
