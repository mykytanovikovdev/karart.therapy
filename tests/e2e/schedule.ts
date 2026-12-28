import { expect, type APIRequestContext } from '@playwright/test'

export const EVERY_NIGHT = '0 1 * * *'

/** Runs the tasks of a schedule from wrangler.jsonc now. */
export async function runSchedule(request: APIRequestContext, cron: string): Promise<void> {
  const response = await request.get('/cdn-cgi/handler/scheduled', { params: { cron } })
  expect(response.ok()).toBe(true)
}
