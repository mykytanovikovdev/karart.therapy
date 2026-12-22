import { createServer, request as httpRequest, type IncomingMessage } from 'node:http'

import { expect, test } from '@playwright/test'

import { createIssuer } from '../access-token'
import { access } from './cloudflare-access'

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
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'no browser here, once is enough')

  const issuer = await createIssuer()
  const server = createServer((_, response) => response.end(JSON.stringify(issuer.certs)))
  await new Promise<void>((resolve) => server.listen(Number(new URL(access.issuer).port), resolve))

  try {
    const host = 'site.account.workers.dev'
    const enter = async (audience: string) =>
      open(baseURL, {
        host,
        'cf-access-jwt-assertion': await issuer.sign({ ...access, audience }),
      })

    expect((await open(baseURL, { host })).statusCode).toBe(403)
    expect((await enter('another-application')).statusCode).toBe(403)

    const allowed = await enter(access.audience)
    expect(allowed.statusCode).toBe(200)
    expect(allowed.headers['x-robots-tag']).toBe('noindex, nofollow')
  } finally {
    server.close()
  }
})

test('other addresses can be indexed', async ({ baseURL }) => {
  for (const host of ['example.com', 'site.workers.dev.example.com']) {
    const response = await open(baseURL, { host })
    expect(response.statusCode).toBe(200)
    expect(response.headers['x-robots-tag']).toBeUndefined()
  }
})
