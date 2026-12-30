import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { request as httpRequest, type IncomingMessage } from 'node:http'

import type { Page } from '@playwright/test'

import type { EventItem, PricesPage, RulesPage } from '@/payload-types'

import { admin } from '../fixtures'

import { accessHeaders } from './access'
import { listedPages } from './listed-pages'
import { renewSite } from './renew-site'
import { EVERY_NIGHT, runSchedule } from './schedule'
import { expect, test } from './visitor'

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

test.beforeAll(renewSite)

const quickly = expect.configure({ timeout: 1000 })

/** The first visit after a publication may share a render that began before it: docs/page-cache.md. */
const openRenewed = (page: Page, path: string, check: () => Promise<void>, status = 200) =>
  expect(async () => {
    expect((await page.goto(path))?.status()).toBe(status)
    await check()
  }).toPass({ timeout: 10_000 })

async function expectPhotos(page: Page) {
  for (const image of await page.locator('img:visible').all()) {
    await image.scrollIntoViewIfNeeded()
    await expect(image).toHaveJSProperty('complete', true)
    expect(await image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  }
}

const structuredData = async (page: Page) =>
  (await page.locator('script[type="application/ld+json"]').allTextContents()).map(
    (text) => JSON.parse(text) as { '@type'?: string; '@graph'?: object[] },
  )

test('home page opens in Russian', async ({ page }) => {
  const response = await page.goto('/')

  expect(response?.status()).toBe(200)
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test.describe('the home page', () => {
  test('shows everything, and the thread goes through it', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Психолог в городе Примерск')
    // The price comes from the list of services.
    await expect(page.getByText(/Приходи\sна\sпервую\sвстречу:\s1\sчас,\s€10\./)).toBeVisible()
    await expectPhotos(page)

    for (const width of [320, 390, 768, 1040, 1440]) {
      await page.setViewportSize({ width, height: 800 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      await expect(async () => {
        const edges = await page
          .locator('[data-thread="layer"] path')
          .evaluateAll((paths) =>
            paths
              .map((path) => path.getBoundingClientRect())
              .flatMap(({ left, right }) => [left, right]),
          )
        expect(Math.min(...edges)).toBeGreaterThan(0)
        expect(Math.max(...edges)).toBeLessThan(width)
      }).toPass({ timeout: 3000 })
    }
  })

  test('has a picture for a link and an icon', async ({ page, request }) => {
    await page.goto('/')
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      /\/img\/share\.png/,
    )
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      'content',
      'summary_large_image',
    )
    for (const icon of await page.locator('link[rel*="icon"]').all()) {
      const answer = await request.get((await icon.getAttribute('href')) ?? '')
      expect(answer.headers()['content-type']).toMatch(/^image\//)
    }
    await expect(page.locator('link[rel*="icon"]')).toHaveCount(3)
  })

  test('tells search engines who it is and where', async ({ page }) => {
    await page.goto('/')
    const [facts] = await structuredData(page)

    expect(facts?.['@graph']).toEqual([
      expect.objectContaining({ '@type': 'WebSite', name: 'Анна Примерова' }),
      expect.objectContaining({ '@type': 'Person', name: 'Анна Примерова' }),
      expect.objectContaining({
        '@type': 'LocalBusiness',
        address: expect.objectContaining({ addressLocality: 'Примерск' }),
        openingHoursSpecification: expect.objectContaining({
          dayOfWeek: ['Monday', 'Tuesday', 'Friday'],
          opens: '10:00',
        }),
      }),
    ])
  })

  test('stands still for the drawings, and the reader goes from one to another', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/')
    const methods = page.locator('[data-thread="method"]')
    const isActive = (index: number) => expect(methods.nth(index)).toHaveAttribute('data-active')
    await expect(page.locator('main')).toHaveAttribute('data-motion', 'on')

    // A phone shows a shorter word, and the button is called by the word that is seen.
    const tab = page.getByRole('button', { name: isMobile ? 'Глина' : 'Лепка', exact: true })
    await tab.click()
    await isActive(1)
    await expect(tab).toHaveAttribute('aria-current', 'true')
    await expect(page.getByRole('heading', { name: 'Направления' })).toBeInViewport()

    // The keyboard reaches the words that are not shown yet or any more.
    await methods.nth(0).getByRole('link').focus()
    await isActive(0)
    await methods.nth(0).getByRole('button').click()
    await isActive(1)
    await expect(methods.nth(1).getByRole('link')).toBeFocused()
  })

  test('has the thread at the same place after a reload', async ({ page }) => {
    const drawn = () =>
      page
        .locator('[data-thread="layer"] path')
        .evaluateAll((paths) =>
          paths.map((path) => [
            getComputedStyle(path).visibility,
            getComputedStyle(path).strokeDasharray,
          ]),
        )
    await page.goto('/')
    await expect(page.locator('[data-thread="layer"] path').first()).toBeAttached()
    await page.evaluate(() => {
      scrollTo(0, 1500)
    })
    await page.waitForTimeout(1000)
    const before = await drawn()
    expect(before.some(([visibility]) => visibility === 'visible')).toBe(true)
    expect(before.some(([visibility]) => visibility === 'hidden')).toBe(true)

    await page.reload()
    await expect(async () => {
      expect(await drawn()).toEqual(before)
    }).toPass({ timeout: 3000 })
  })

  const wholeThread = async (page: Page) => {
    await expect(page.locator('main > svg > g path[d^="M"]').first()).toBeAttached()
    await expect(page.locator('[data-thread="layer"] path')).toHaveCount(0)
    for (const link of await page.locator('[data-thread="method"] a').all()) {
      await link.scrollIntoViewIfNeeded()
      await expect(link).toBeInViewport()
      await expect(link).toHaveCSS('opacity', '1')
    }
  }

  test('is whole at once for those who asked for less motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await wholeThread(page)
  })

  test('is whole when the script of the motion does not load', async ({ page }) => {
    const [motion] = readdirSync('.open-next/assets/_next/static/chunks').filter(
      (name) =>
        name.endsWith('.js') &&
        readFileSync(`.open-next/assets/_next/static/chunks/${name}`, 'utf8').includes(
          'does not fit into this screen',
        ),
    )
    await page.route(`**/${motion}`, (route) => route.abort())
    await page.goto('/')
    await wholeThread(page)
  })

  test('gives the list back when no script loads at all', async ({ page }) => {
    await page.route('**/*.js', (route) => route.abort())
    await page.goto('/')
    // The words of the first direction are never hidden.
    await expect(page.locator('[data-thread="method-words"]').first()).toHaveCSS('opacity', '1')
    await expect(page.locator('main')).toHaveAttribute('data-motion', 'off', { timeout: 10_000 })
    await expect(page.locator('[data-thread="method-words"]').last()).toHaveCSS('opacity', '1')
  })

  test('gives the list back when the words no longer fit', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('main')).toHaveAttribute('data-motion', 'on')
    await page.setViewportSize({ width: 320, height: 400 })
    await expect(page.locator('main')).toHaveAttribute('data-motion', 'off')
    await wholeThread(page)
  })

  test.describe('without scripts', () => {
    test.use({ javaScriptEnabled: false })

    test('can be read to the end', async ({ page }) => {
      await page.goto('/')
      for (const name of ['С чем приходят', 'Что такое арт-терапия', 'Направления', 'Как начать']) {
        await expect(
          page.getByRole('heading', { name: new RegExp(name.replace('-', '-\u2060?')) }),
        ).toBeVisible()
      }
      await expect(page.getByRole('link', { name: 'Обо мне' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Меню' })).toBeHidden()
    })
  })
})

test.describe('an inner page', () => {
  for (const [path, title] of [
    ['/about', 'Обо мне'],
    ['/services', 'Услуги'],
    ['/prices', 'Цены'],
    ['/contacts', 'Контакты'],
    ['/booking', 'Записаться на встречу'],
    ['/art-therapy', 'Как работает арт-терапия'],
    ['/methods', 'Направления арт-терапии'],
    ['/methods/clay', 'Лепка'],
    ['/events', 'Группы и встречи'],
  ] as const) {
    test(`${path} fits into every screen and tells search engines where it is`, async ({
      page,
    }) => {
      expect((await page.goto(path))?.status()).toBe(200)
      const heading = page.getByRole('heading', { level: 1 })
      expect((await heading.textContent())?.replace('\u2060', '').replaceAll('\u00a0', ' ')).toBe(
        title,
      )
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        new RegExp(`${path}$`),
      )
      expect(await structuredData(page)).toContainEqual(
        expect.objectContaining({ '@type': 'BreadcrumbList' }),
      )
      await expectPhotos(page)

      for (const width of [320, 390, 768, 1040, 1440]) {
        await page.setViewportSize({ width, height: 800 })
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      }
    })
  }

  test('about: search engines learn whose page it is', async ({ page }) => {
    await page.goto('/about')
    expect(await structuredData(page)).toContainEqual(
      expect.objectContaining({
        '@type': 'ProfilePage',
        mainEntity: expect.objectContaining({
          name: 'Анна Примерова',
        }),
      }),
    )
  })

  test('services: go in the order of the admin panel, each to its own next step', async ({
    page,
  }) => {
    await page.goto('/services')
    const services = page.locator('main article')
    await expect(services.getByRole('heading')).toHaveText([
      'Первая встреча',
      'Консультация',
      'Группа',
    ])
    await expect(services.first()).toContainText(/1\sчас, очно или онлайн, €10/)
    await expect(services.getByRole('link')).toHaveText([
      'Записаться на знакомство',
      'Начать со знакомства',
      'Смотреть анонсы',
    ])

    await page.getByRole('link', { name: /С\sчем я\sработаю/ }).click()
    await expect(page.getByRole('heading', { name: /^С\sчем работаю/ })).toBeInViewport()
  })

  test('prices: hang on the thread, and every sheet has one way on', async ({ page }) => {
    await page.goto('/prices')
    const sheet = (name: string) =>
      page.locator('section').filter({ has: page.getByRole('heading', { name, level: 2 }) })

    const therapy = sheet('Терапия')
    await expect(therapy.getByRole('heading', { level: 3 })).toHaveCount(2)
    await expect(therapy.getByText(/^€\d+$/)).toHaveCount(2)
    await expect(therapy.getByRole('link')).toHaveAttribute('href', '/booking')

    const meetings = sheet('Группы и вечеринки')
    await expect(meetings.getByText(/лари$/)).toBeVisible()
    await expect(meetings.getByRole('link')).toHaveAttribute('href', '/events')
  })

  test('prices: a question opens, and an erased text leaves no empty section', async ({
    page,
    baseURL,
  }) => {
    await page.goto('/prices')
    await expect(page.getByText(/20–30\sлари/)).toBeVisible()
    const answer = page.getByText(/^Да, кроме групп/)
    await expect(answer).toBeHidden()
    await page.getByText('Можно онлайн?').click()
    await expect(answer).toBeVisible()

    const payment = page.getByRole('heading', { name: 'Как оплатить' })
    await expect(payment).toBeVisible()
    const headers = { ...(await accessHeaders(page.request, admin.email)), origin: String(baseURL) }
    const address = '/api/globals/prices'
    const { payment: before } = (await (
      await page.request.get(address, { headers })
    ).json()) as PricesPage
    const save = async (data: Partial<PricesPage>) => {
      expect((await page.request.post(address, { data, headers })).ok()).toBe(true)
    }
    await save({ payment: { ...before, text: null } })
    await openRenewed(page, '/prices', () => quickly(payment).toHaveCount(0))
    await save({ payment: before })
  })

  test('events: the group to follow, not the account for messages', async ({ page }) => {
    await page.goto('/events')
    const links = page.locator('main').getByRole('link')
    await expect(links.filter({ hasText: 'Telegram' })).toHaveAttribute(
      'href',
      'https://t.me/+ExampleGroup',
    )
  })

  test('contacts: where, when and how to write', async ({ page }) => {
    await page.goto('/contacts')
    await expect(page.locator('address')).toContainText('Примерск')
    await expect(
      page.getByText(/^Понедельник, вторник, пятница, с\s10:00\sдо\s18:00$/),
    ).toBeVisible()
    const links = page.locator('main').getByRole('link')
    await expect(links.filter({ hasText: 'Оставить заявку' })).toHaveAttribute('href', '/booking')
    await expect(links.filter({ hasText: 'Telegram' })).toHaveAttribute(
      'href',
      'https://t.me/example',
    )
    const facts = (await structuredData(page)).flatMap((data) => data['@graph'] ?? [])
    expect(facts).toContainEqual(expect.objectContaining({ '@type': 'LocalBusiness' }))
  })
})

test.describe('directions', () => {
  test('show their own photo in a link, not the common picture', async ({ page }) => {
    await page.goto('/methods/clay')
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      /\/img\/sample\.png/,
    )
  })

  test('lead from the list to a page and on to the others', async ({ page }) => {
    await page.goto('/methods')
    const list = page.locator('main li')
    await expect(list.getByRole('heading')).toHaveText(['Рисунок', 'Лепка', 'Песочница', 'Карты'])

    await list.nth(1).getByRole('link').click()
    await expect(page).toHaveURL('/methods/clay')
    await expect(page.getByText('Бумага, карандаши и\u00a0всё, что найдётся')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Творческая работа' })).toBeVisible()
    await expect(page.locator('main ul a')).toHaveText(['Рисунок', 'Песочница', 'Карты'])

    const [breadcrumbs] = await structuredData(page)
    expect(breadcrumbs).toMatchObject({
      itemListElement: [{}, { name: 'Направления арт-терапии' }, { name: 'Лепка' }],
    })
  })

  test('that do not exist answer 404 and are not stored: writes are paid for', async ({
    request,
  }) => {
    const path = `/methods/unknown-${Date.now()}`
    for (let visit = 0; visit < 2; visit++) {
      const response = await request.get(path)
      expect(response.status()).toBe(404)
      expect(response.headers()['x-nextjs-cache']).not.toBe('HIT')
    }
  })
})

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
    const headers = { origin: String(baseURL) }
    expect((await request.post('/api/renew-site', { headers })).status()).toBe(403)
  })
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

test('search engines get the list of pages and stay out of the admin panel', async ({
  request,
}) => {
  const rules = await (await request.get('/robots.txt')).text()
  expect(rules).toContain('Disallow: /admin\n')
  expect(rules).toMatch(/^Sitemap: http.+\/sitemap\.xml$/m)

  const pages = await listedPages(request)
  expect(pages).toEqual(expect.arrayContaining(['/', '/about', '/methods/clay', '/contacts']))
  expect(pages.filter((path) => /^\/(booking\/|admin|api)/.test(path))).toEqual([])
})

test('a visit at the moment of a publication does not bring the old page back', async ({
  request,
  baseURL,
}) => {
  const headers = { ...(await accessHeaders(request, admin.email)), origin: String(baseURL) }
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

test('only the admin panel asks for the theme, which makes Chrome load a page twice', async ({
  request,
}) => {
  for (const path of ['/', '/prices', '/nothing-here']) {
    expect((await request.get(path)).headers()).not.toHaveProperty('critical-ch')
  }
  const headers = await accessHeaders(request, admin.email)
  expect((await request.get('/admin', { headers })).headers()).toHaveProperty('critical-ch')
})

test('the paper that prices load in advance is the paper that they use', async ({ page }) => {
  await page.goto('/prices')
  // Next.js adds pictures of the pages that the links lead to, so there may be more of them.
  const early = await page
    .locator('link[rel=preload][as=image]')
    .evaluateAll((links) =>
      (links as HTMLLinkElement[])
        .filter(({ media }) => matchMedia(media).matches)
        .map(({ href }) => href),
    )
  const used = await page
    .locator('main section > div')
    .first()
    .evaluate((sheet) => {
      const { maskImage, backgroundImage } = getComputedStyle(sheet, '::before')
      return [...(maskImage + backgroundImage).matchAll(/url\("(.+?)"\)/g)].map(
        ([, address]) => address,
      )
    })
  expect(used).toHaveLength(2)
  expect(early).toEqual(expect.arrayContaining(used))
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

test('www leads to the main address before anything else is checked', async ({ baseURL }) => {
  const response = await open(`${baseURL}/admin?a=b`, {
    host: `www.${new URL(String(baseURL)).host}`,
  })
  expect(response.statusCode).toBe(301)
  expect(response.headers.location).toBe(`${baseURL}/admin?a=b`)
})

test('other addresses can be indexed', async ({ baseURL }) => {
  for (const host of ['example.com', 'site.workers.dev.example.com']) {
    const response = await open(baseURL, { host })
    expect(response.statusCode).toBe(200)
    expect(response.headers['x-robots-tag']).toBeUndefined()
  }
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
