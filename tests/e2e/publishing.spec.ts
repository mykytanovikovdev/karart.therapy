import { execFileSync } from 'node:child_process'

import type { RulesPage } from '@/payload-types'

import { changeHeaders } from './access'
import { listedPages, openRenewed, quickly } from './pages'
import { renewSite } from './renew-site'
import { expect, test } from './visitor'

test.beforeAll(renewSite)

test('a change in the admin panel is on the site without a new build', async ({
  page,
  baseURL,
}) => {
  const headers = await changeHeaders(page.request, baseURL)
  const save = async (data: Partial<RulesPage>, query = '') => {
    const response = await page.request.post(`/api/globals/rules${query}`, { data, headers })
    expect(response.ok()).toBe(true)
  }
  const heading = page.getByRole('heading', { level: 1 })

  await save({ title: 'Правила', _status: 'published' })
  await openRenewed(page, '/rules', () => quickly(heading).toHaveText('Правила'))
  await expect(page).toHaveTitle(/^Правила — /)

  // Telegram and Instagram open the picture without an account.
  const picture = await page.locator('meta[property="og:image"]').getAttribute('content')
  const { pathname, search } = new URL(picture ?? '')
  expect((await page.request.get(pathname + search)).headers()['content-type']).toBe('image/jpeg')

  await save({ title: 'Черновик' }, '?draft=true')
  await page.goto('/rules')
  await expect(heading).toHaveText('Правила')

  await save({ _status: 'draft' })
  await openRenewed(page, '/rules', () => quickly(heading).toHaveText('Такой страницы нет'), 404)
  await expect(page).toHaveTitle('Такой страницы нет')
  await expect.poll(() => listedPages(page.request)).not.toContain('/rules')

  await save({ title: 'Правила работы', _status: 'published' })
  await openRenewed(page, '/rules', () => quickly(heading).toHaveText('Правила работы'))
  await expect.poll(() => listedPages(page.request)).toContain('/rules')
})

test('a visit at the moment of a publication does not bring the old page back', async ({
  request,
  baseURL,
}) => {
  const headers = await changeHeaders(request, baseURL)
  const save = async (lead: string) => {
    const data = { lead, _status: 'published' }
    const response = await request.post('/api/globals/events-page', { data, headers })
    expect(response.ok()).toBe(true)
  }

  // Without the correction in page-cache.ts about every third round fails.
  for (let round = 0; round < 12; round++) {
    await save(`Before ${round}.`)
    const visit = request.get('/events')
    await new Promise((resolve) => setTimeout(resolve, round * 2))
    await save(`After ${round}.`)
    await visit
    expect(await (await request.get('/events')).text()).toContain(`After ${round}.`)
  }
  await save('Ближайшие даты.')
})

test('what was published during a deploy appears when it ends', async ({ page }) => {
  const local = ['--local', '--persist-to', '.wrangler/state-e2e']
  /** Around the Worker, like a publication that only the previous version knows about. */
  const publish = (title: string) => {
    const sql = `UPDATE rules SET title = '${title}'`
    execFileSync('pnpm', ['exec', 'wrangler', 'd1', 'execute', 'D1', ...local, '--command', sql])
  }
  const heading = page.getByRole('heading', { level: 1 })
  await page.goto('/rules')
  await expect(heading).toHaveText('Правила работы')

  publish('Правила после деплоя')
  await page.reload()
  await expect(heading).toHaveText('Правила работы')
  execFileSync('node', ['scripts/renew-pages.mjs', ...local])
  await openRenewed(page, '/rules', () => quickly(heading).toHaveText('Правила после деплоя'))

  publish('Правила работы')
  execFileSync('node', ['scripts/renew-pages.mjs', ...local])
  await openRenewed(page, '/rules', () => quickly(heading).toHaveText('Правила работы'))
})
