import { expect, type APIRequestContext, type Page } from '@playwright/test'

export const quickly = expect.configure({ timeout: 1000 })

/** The first visit after a publication may share a render that began before it: docs/page-cache.md. */
export const openRenewed = (page: Page, path: string, check: () => Promise<void>, status = 200) =>
  expect(async () => {
    expect((await page.goto(path))?.status()).toBe(status)
    await check()
  }).toPass({ timeout: 10_000 })

export async function expectPhotos(page: Page) {
  for (const image of await page.locator('img:visible').all()) {
    await image.scrollIntoViewIfNeeded()
    await expect(image).toHaveJSProperty('complete', true)
    expect(await image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  }
}

export const structuredData = async (page: Page) =>
  (await page.locator('script[type="application/ld+json"]').allTextContents()).map(
    (text) => JSON.parse(text) as { '@type'?: string; '@graph'?: object[] },
  )

/** The paths of the sitemap: every page that a visitor may find. */
export async function listedPages(request: APIRequestContext): Promise<string[]> {
  const list = await (await request.get('/sitemap.xml')).text()
  return [...list.matchAll(/<loc>(.+?)<\/loc>/g)].map(([, url = '']) => new URL(url).pathname)
}
