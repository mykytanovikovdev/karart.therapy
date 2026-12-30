import type { APIRequestContext } from '@playwright/test'

/** The paths of the sitemap: every page that a visitor may find. */
export async function listedPages(request: APIRequestContext): Promise<string[]> {
  const list = await (await request.get('/sitemap.xml')).text()
  return [...list.matchAll(/<loc>(.+?)<\/loc>/g)].map(([, url = '']) => new URL(url).pathname)
}
