import { request as httpRequest, type IncomingMessage } from 'node:http'

import { expect, test } from '@playwright/test'

import type { RulesPage } from '@/payload-types'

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

test('a change in the admin panel is on the site without a new build', async ({
  page,
  baseURL,
}) => {
  const headers = { ...(await accessHeaders(page.request, admin.email)), origin: String(baseURL) }
  const save = async (data: Partial<RulesPage>, query = '') => {
    const response = await page.request.post(`/api/globals/rules${query}`, { data, headers })
    expect(response.ok()).toBe(true)
  }
  const heading = page.getByRole('heading', { level: 1 })

  await save({ title: 'Правила', _status: 'published' })
  expect((await page.goto('/rules'))?.status()).toBe(200)
  await expect(heading).toHaveText('Правила')
  await expect(page).toHaveTitle(/^Правила — /)

  // Telegram and Instagram open the picture without an account.
  const picture = await page.locator('meta[property="og:image"]').getAttribute('content')
  const { pathname, search } = new URL(picture ?? '')
  expect((await page.request.get(pathname + search)).headers()['content-type']).toBe('image/jpeg')

  await save({ title: 'Черновик' }, '?draft=true')
  await page.goto('/rules')
  await expect(heading).toHaveText('Правила')

  await save({ _status: 'draft' })
  expect((await page.goto('/rules'))?.status()).toBe(404)

  await save({ title: 'Правила работы', _status: 'published' })
  expect((await page.goto('/rules'))?.status()).toBe(200)
  await expect(heading).toHaveText('Правила работы')
})

test('an unknown address answers 404 in the design of the site', async ({ page }) => {
  expect((await page.goto('/nothing-here'))?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Такой страницы нет')
  await page.getByRole('link', { name: 'На главную' }).click()
  await expect(page).toHaveURL('/')
})

test('the menu of a phone keeps the focus and closes by itself', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'A wide screen shows all the links at once.')
  await page.goto('/nothing-here')
  const open = page.getByRole('button', { name: 'Меню' })
  const menu = page.getByRole('dialog')

  await open.click()
  await expect(menu).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(open).toBeFocused()

  await open.click()
  await menu.getByRole('link', { name: 'Обо мне' }).click()
  await expect(page).toHaveURL('/about')
  await expect(menu).toBeHidden()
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
