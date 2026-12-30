import type { BrowserContext } from '@playwright/test'

import { admin } from '../fixtures'

import { accessHeaders } from './access'
import { expect, test } from './visitor'

const signIn = async (context: BrowserContext) => {
  await context.setExtraHTTPHeaders(await accessHeaders(context.request, admin.email))
}

test('an editor looks at a draft on the site, and visitors do not see it', async ({
  page,
  context,
  baseURL,
}, testInfo) => {
  const draft = `Черновик ${testInfo.project.name}`
  const published = /^Как работает арт/
  await signIn(context)
  await page.goto('/admin/globals/art-therapy')

  const show = page.getByRole('button', { name: 'Посмотреть на сайте' })
  await expect(show).toBeInViewport({ ratio: 1 })
  await expect(page.locator('#action-save')).toBeInViewport({ ratio: 1 })
  // The button saves the draft by itself.
  await page.getByLabel('Заголовок страницы').fill(draft)
  await expect(page.getByRole('button', { name: 'Опубликовать на сайте' })).toBeEnabled()
  const [site] = await Promise.all([context.waitForEvent('page'), show.click()])

  const heading = site.getByRole('heading', { level: 1 })
  await expect(heading).toHaveText(draft)
  await expect(site.getByText('Это черновик. Посетители его не видят.')).toBeVisible()
  expect((await site.request.get('/art-therapy')).headers()['cache-control']).toContain('no-store')

  // Somebody signed out, but the cookie of the preview is still there.
  await context.setExtraHTTPHeaders({})
  await site.reload()
  await expect(heading).toHaveText(published)

  await signIn(context)
  await site.reload()
  await expect(heading).toHaveText(draft)
  await site.getByRole('link', { name: 'Что видят посетители' }).click()
  await expect(heading).toHaveText(published)
  await expect(site).toHaveURL(`${baseURL}/art-therapy`)
  await expect(site.getByText('Это черновик')).toHaveCount(0)
})

test('a new direction opens at its own address', async ({ page, context }, testInfo) => {
  const slug = `aromas-${testInfo.project.name}`
  const title = `Ароматы ${testInfo.project.name}`
  await signIn(context)
  await page.goto('/admin/collections/methods/create')
  await page.getByLabel('Название').fill(title)
  await page.getByLabel('Адрес страницы').fill(slug)
  const [site] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('button', { name: 'Посмотреть на сайте' }).click(),
  ])

  await expect(site).toHaveURL(new RegExp(`/methods/${slug}$`))
  await expect(site.getByRole('heading', { level: 1 })).toHaveText(title)
  await expect(site.getByText('«Коротко о направлении» не заполнено')).toBeVisible()
  await site.close()

  // With an address that cannot be published there is no page yet, and the list opens.
  await page.getByLabel('Адрес страницы').fill('Ароматы и масла')
  const [list] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('button', { name: 'Посмотреть на сайте' }).click(),
  ])
  await expect(list).toHaveURL(/\/methods$/)
  await expect(list.getByRole('heading', { name: title })).toBeVisible()
})

test('the cookie of the preview does not make the site render pages anew', async ({ request }) => {
  const headers = await accessHeaders(request, admin.email)
  const opened = await request.get('/api/preview/on?path=/', { headers, maxRedirects: 0 })
  const [, key] = /__prerender_bypass=([^;]+)/.exec(opened.headers()['set-cookie'] ?? '') ?? []
  expect(key).toBeTruthy()

  const attack = { headers: { 'x-prerender-revalidate': String(key) } }
  expect((await request.get('/about', attack)).status()).toBe(400)
})

test('the preview is closed for visitors and leads only to pages of the site', async ({
  request,
}) => {
  const options = { maxRedirects: 0 }
  expect((await request.get('/api/preview/on?path=/', options)).status()).toBe(403)

  const headers = await accessHeaders(request, admin.email)
  const open = (path: string) =>
    request.get(`/api/preview/on?path=${encodeURIComponent(path)}`, { ...options, headers })

  expect((await open('/methods/sand')).headers().location).toBe('/methods/sand')
  for (const path of [
    '',
    '//evil.com',
    '/\\evil.com',
    'https://evil.com',
    '/\t/evil.com',
    '/a\n',
  ]) {
    expect((await open(path)).status(), path).toBe(400)
  }
})
