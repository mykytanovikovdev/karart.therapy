import type { Page } from '@playwright/test'

import { admin } from '../fixtures'

import { accessHeaders } from './access'
import { expect, test } from './visitor'

const edit = (page: Page) => page.getByText('Править', { exact: true })

test('an editor goes from a page of the site to its texts until signing out', async ({ page }) => {
  await page.goto('/services')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(edit(page)).toHaveCount(0)

  await page.setExtraHTTPHeaders(await accessHeaders(page.request, admin.email))
  await page.goto('/admin')
  await expect(page.getByTitle('Выйти')).toBeAttached()

  await page.goto('/services')
  await edit(page).click()
  await page.getByRole('link', { name: 'Услуги и цены' }).click()
  await expect(page).toHaveURL(/\/admin\/collections\/services/)

  // One place to edit needs no menu.
  await page.goto('/about')
  await edit(page).click()
  await expect(page).toHaveURL(/\/admin\/globals\/about$/)
  await expect(page.getByLabel('Заголовок страницы')).toBeVisible()
  await page.getByRole('link', { name: 'На сайт', exact: true }).click()
  await expect(page).toHaveURL('/about')

  await page.route('**/cdn-cgi/access/logout', (route) => route.fulfill({ body: 'Signed out' }))
  await page.goto('/admin')
  await page.getByTitle('Выйти').dispatchEvent('click')
  await expect(page.getByText('Signed out')).toBeVisible()
  await page.goto('/services')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(edit(page)).toHaveCount(0)
})

test('the link from an event leads to its page, or to the list when it has none', async ({
  request,
}) => {
  const options = { maxRedirects: 0 }
  expect((await request.get('/api/open-event?id=1', options)).status()).toBe(403)

  const headers = await accessHeaders(request, admin.email)
  const response = await request.get('/api/events?where[title][equals]=Будущая встреча', {
    headers,
  })
  const { docs } = (await response.json()) as { docs: { id: number }[] }
  const open = async (id: string | number | undefined) =>
    (await request.get(`/api/open-event?id=${id}`, { ...options, headers })).headers().location
  expect(await open(docs[0]?.id)).toBe(`/events/${docs[0]?.id}`)
  expect(await open(999_999)).toBe('/events')
  expect(await open('//evil.com')).toBe('/events')
})

test('the page of a direction leads to this direction and back', async ({ request }) => {
  const options = { maxRedirects: 0 }
  expect((await request.get('/api/edit-method?slug=sand', options)).status()).toBe(403)

  const headers = await accessHeaders(request, admin.email)
  const open = async (query: string) =>
    (await request.get(`/api/edit-method${query}`, { ...options, headers })).headers().location
  const response = await request.get('/api/methods?where[slug][equals]=sand', { headers })
  const { docs } = (await response.json()) as { docs: { id: number }[] }

  expect(await open('?slug=sand')).toBe(`/admin/collections/methods/${docs[0]?.id}`)
  expect(await open('?slug=nothing')).toBe('/admin/collections/methods')
  expect(await open('')).toBe('/admin/collections/methods')

  const back = async (id: string | number | undefined) =>
    (await request.get(`/api/open-method?id=${id}`, { ...options, headers })).headers().location
  expect(await back(docs[0]?.id)).toBe('/methods/sand')
  expect(await back(999_999)).toBe('/methods')
  expect(await back('//evil.com')).toBe('/methods')
})
