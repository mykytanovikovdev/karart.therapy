import type { Page } from '@playwright/test'

import type { EventItem } from '@/payload-types'

import { admin } from '../fixtures'

import { accessHeaders } from './access'
import { expectPhotos, listedPages, openRenewed, quickly, structuredData } from './pages'
import { renewSite } from './renew-site'
import { EVERY_NIGHT, runSchedule } from './schedule'
import { expect, test } from './visitor'

test.beforeAll(renewSite)

test.describe('events', () => {
  const change = async (page: Page, method: 'post' | 'patch', path: string, data: object) => {
    const headers = await accessHeaders(page.request, admin.email)
    const origin = new URL(page.url()).origin
    const response = await page.request[method](`/api/events${path}`, {
      data,
      headers: { ...headers, origin },
    })
    expect(response.ok()).toBe(true)
  }

  test('show when, where and for how much', async ({ page }) => {
    await page.goto('/events')
    const event = page.locator('main li').filter({ hasText: 'Будущая встреча' })
    await expect(event).toContainText(/, 12:00–15:00, 25\sлари/)
    await expect(event).toContainText('Выдуманная улица')
    await expect(page.getByText('Прошедшая встреча')).toHaveCount(0)
  })

  const idOf = async (page: Page, title: string) => {
    const headers = await accessHeaders(page.request, admin.email)
    const query = new URLSearchParams({ 'where[title][equals]': title, depth: '0' })
    const found = await page.request.get(`/api/events?${query}`, { headers })
    const { docs } = (await found.json()) as { docs: EventItem[] }
    return docs[0]?.id
  }

  test('open by a tap anywhere on the announcement and tell the whole story', async ({ page }) => {
    await page.goto('/events')
    const event = page.locator('main li').filter({ hasText: 'Будущая встреча' })
    await expect(event.getByRole('link', { name: 'Подробнее' })).toBeVisible()
    await event.click()
    await expect(page).toHaveURL(/\/events\/\d+$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Будущая встреча')

    const path = new URL(page.url()).pathname
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      new RegExp(`${path}$`),
    )
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0)
    const [breadcrumbs] = await structuredData(page)
    expect(breadcrumbs).toMatchObject({
      itemListElement: [{}, { name: 'Группы и встречи' }, { name: 'Будущая встреча' }],
    })

    const story = page.getByRole('article')
    await expect(story.getByRole('heading')).toHaveText('Что будет')
    for (const text of [
      'Выдуманный кабинет',
      'Краски уже на столе',
      'Утром рисуем',
      'До встречи',
    ]) {
      await expect(story.getByText(text)).toBeVisible()
    }
    await story.getByText('Можно опоздать?').click()
    await expect(story.getByText('Можно.', { exact: true })).toBeVisible()
    await expectPhotos(page)
    for (const width of [320, 390, 768, 1040, 1440]) {
      await page.setViewportSize({ width, height: 800 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }

    await page.getByRole('link', { name: 'Записаться на встречу' }).click()
    await expect(page).toHaveURL(path.replace('events', 'booking'))
  })

  test('show a photo whole, and several one after another', async ({ page }) => {
    await page.goto(`/events/${await idOf(page, 'Будущая встреча')}`)
    const photos = page.getByRole('link', { name: 'Открыть фото целиком' })
    await expect(photos).toHaveCount(5)
    const viewer = page.getByRole('dialog', { name: 'Просмотр фото' })

    await page.locator('figure').filter({ hasText: 'Выдуманный кабинет' }).getByRole('link').click()
    await expect(viewer.getByText('Выдуманный кабинет')).toBeVisible()
    await expect(viewer.locator('img')).toHaveJSProperty('complete', true)
    await viewer.getByRole('button', { name: 'Закрыть фото' }).click()
    await expect(viewer).toHaveCount(0)

    await photos.last().click()
    await expect(viewer.getByText('2 из 2')).toBeVisible()
    await page.keyboard.press('ArrowRight')
    await viewer.getByRole('button', { name: 'Предыдущее фото' }).click()
    await expect(viewer.getByText('1 из 2')).toBeVisible()
    await page.keyboard.press('ArrowRight')
    await expect(viewer.getByText('2 из 2')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(viewer).toHaveCount(0)
    await expect(photos.last()).toBeFocused()

    // On a slow connection the thread runs until the photo comes.
    const photo = '**/img/**'
    await page.route(photo, () => undefined)
    await photos.first().click()
    await expect(viewer.getByRole('status')).toBeVisible()
    // Lets the held requests go.
    await page.unroute(photo)
    await expect(viewer.getByRole('status')).toHaveCount(0)
    await page.keyboard.press('Escape')

    // What a browser without scripts opens.
    const picture = await page.request.get(String(await photos.last().getAttribute('href')))
    expect(picture.headers()['content-type']).toMatch(/^image\//)
  })

  test('send nothing to YouTube until the video is started', async ({ page }) => {
    const visits: string[] = []
    page.on('request', (request) => {
      const { hostname, href } = new URL(request.url())
      if (/youtube|google|ytimg/.test(hostname)) visits.push(href)
    })
    await page.route('https://www.youtube-nocookie.com/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: 'The player' }),
    )
    await page.goto(`/events/${await idOf(page, 'Будущая встреча')}`)
    await expectPhotos(page)
    expect(visits).toEqual([])

    await page.getByRole('link', { name: 'Смотреть видео' }).click()
    const player = page.frameLocator('iframe[title="Видео на YouTube"]')
    await expect(player.getByText('The player')).toBeVisible()
    expect(visits).toEqual([expect.stringContaining('/embed/abcdefghijk?')])
  })

  test('that are over keep their page, but not for a search', async ({ page }) => {
    await page.goto(`/events/${await idOf(page, 'Прошедшая встреча')}`)
    await expect(page.getByText('Эта встреча уже прошла.')).toBeVisible()
    await expect(page.getByRole('main').getByRole('link', { name: /Записаться/ })).toHaveCount(0)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex')
    const pages = await listedPages(page.request)
    expect(pages).not.toContain(new URL(page.url()).pathname)
    expect(pages).toContain(`/events/${await idOf(page, 'Будущая встреча')}`)
    await page.getByRole('link', { name: 'Смотреть анонсы' }).click()
    await expect(page).toHaveURL('/events')
  })

  test('have no page without a story, before publication and at a wrong address', async ({
    page,
  }) => {
    await page.goto('/events')
    const id = await idOf(page, 'Будущая встреча')
    for (const wrong of ['0', `0${id}`, `${id}-a`, 'nothing', '999999']) {
      const response = await page.request.get(`/events/${wrong}`)
      expect(response.status(), wrong).toBe(404)
    }

    const status = async () => (await page.request.get(`/events/${id}`)).status()
    const { story } = (await (
      await page.request.get(`/api/events/${id}?depth=0`, {
        headers: await accessHeaders(page.request, admin.email),
      })
    ).json()) as EventItem
    for (const [hidden, shown] of [
      [{ story: null }, { story }],
      [{ _status: 'draft' }, { _status: 'published' }],
    ] as const) {
      await change(page, 'patch', `/${id}`, hidden)
      await expect.poll(status).toBe(404)
      await change(page, 'patch', `/${id}`, shown)
      await expect.poll(status).toBe(200)
    }
  })

  test('leave the site the night after they are over', async ({ page }) => {
    await page.goto('/events')
    const time = { startsAt_tz: 'Asia/Tbilisi', endsAt_tz: 'Asia/Tbilisi' } as const
    const endsAt = Date.now() + 8000
    await change(page, 'post', '', {
      ...time,
      _status: 'published',
      title: 'Скоро закончится',
      startsAt: new Date(endsAt - 60_000).toISOString(),
      endsAt: new Date(endsAt).toISOString(),
      price: 10,
      text: 'Выдуманная встреча.',
    })
    const event = page.getByRole('heading', { name: 'Скоро закончится' })
    await openRenewed(page, '/events', () => quickly(event).toBeVisible())

    await page.waitForTimeout(Math.max(0, endsAt - Date.now()) + 100)
    await page.goto('/events')
    await expect(event).toBeVisible()
    await runSchedule(page.request, EVERY_NIGHT)
    await openRenewed(page, '/events', () => quickly(event).toHaveCount(0))
  })

  test('may be absent: the page says what to do', async ({ page }) => {
    await page.goto('/events')
    const headers = await accessHeaders(page.request, admin.email)
    const upcoming = `where[endsAt][greater_than]=${new Date().toISOString()}`
    const found = await page.request.get(
      `/api/events?limit=0&where[_status][equals]=published&${upcoming}`,
      {
        headers,
      },
    )
    const { docs } = (await found.json()) as { docs: EventItem[] }
    expect(docs.length).toBeGreaterThan(0)

    for (const { id } of docs) await change(page, 'patch', `/${id}`, { _status: 'draft' })
    const nothing = page.getByRole('heading', { name: /^Пока ничего\sнет/ })
    await openRenewed(page, '/events', () => quickly(nothing).toBeVisible())
    for (const { id } of docs) await change(page, 'patch', `/${id}`, { _status: 'published' })
  })

  test('are renewed at night together with the whole site', async ({ request }) => {
    const visit = async () => (await request.get('/about')).headers()['x-nextjs-cache']
    await expect.poll(visit).toBe('HIT')
    await runSchedule(request, EVERY_NIGHT)
    expect(await visit()).toBe('MISS')
  })

  test('are renewed only from inside', async ({ request, baseURL }) => {
    const origin = String(baseURL)
    const headers = { origin, ...(await accessHeaders(request, admin.email)) }
    expect((await request.post('/api/renew-site', { headers })).status()).toBe(404)
  })
})
