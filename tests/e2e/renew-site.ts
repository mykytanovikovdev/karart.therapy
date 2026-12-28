import { expect, type PlaywrightWorkerArgs } from '@playwright/test'

import { admin } from '../fixtures'

import { accessHeaders } from './access'

/** A build renders the pages from another database. */
export async function renewSite({
  playwright,
  baseURL,
}: Pick<PlaywrightWorkerArgs, 'playwright'> & { baseURL: string | undefined }) {
  const request = await playwright.request.newContext({ baseURL })
  const headers = { ...(await accessHeaders(request, admin.email)), origin: String(baseURL) }
  const response = await request.post('/api/globals/site-settings', { data: {}, headers })
  expect(response.ok()).toBe(true)
  await request.dispose()
}
