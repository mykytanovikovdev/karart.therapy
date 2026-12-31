import type { APIRequestContext, BrowserContext, Page } from '@playwright/test'

import { admin } from '../fixtures.ts'

export const access = { issuer: 'http://localhost:3101', audience: 'e2e-tests-only' }

/** Headers that Cloudflare Access adds to every request of a person whom it let in. */
export async function accessHeaders(
  request: APIRequestContext,
  email: string,
  audience = access.audience,
): Promise<Record<string, string>> {
  const params = new URLSearchParams({ email, audience })
  const response = await request.get(`${access.issuer}/token?${params}`)
  return { 'cf-access-jwt-assertion': await response.text() }
}

/** Headers of a change that the administrator makes: the guard wants to know from which site it comes. */
export const changeHeaders = async (
  request: APIRequestContext,
  baseURL: string | undefined,
): Promise<Record<string, string>> => ({
  ...(await accessHeaders(request, admin.email)),
  origin: String(baseURL),
})

/** What a page of the site gets from a signed-in person: Access does not stand before it and adds no header. */
export const accessCookie = async (request: APIRequestContext, email = admin.email) => ({
  name: 'CF_Authorization',
  value: (await accessHeaders(request, email))['cf-access-jwt-assertion'] ?? '',
})

export const signIn = async (browser: Page | BrowserContext, email = admin.email): Promise<void> =>
  browser.setExtraHTTPHeaders(await accessHeaders(browser.request, email))
