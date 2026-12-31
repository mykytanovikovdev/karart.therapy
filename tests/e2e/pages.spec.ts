import { ui } from '@/content/ui.ru'
import type { PricesPage } from '@/payload-types'

import { changeHeaders } from './access'
import { expectPhotos, openRenewed, quickly, structuredData } from './pages'
import { renewSite } from './renew-site'
import { expect, test } from './visitor'

test.beforeAll(renewSite)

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
    const headers = await changeHeaders(page.request, baseURL)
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
      const { maskImage, backgroundImage } = getComputedStyle(sheet, '::after')
      return [...(maskImage + backgroundImage).matchAll(/url\("(http.+?)"\)/g)].map(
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

test('visitors do not download the words of the admin panel and the letters', async ({ page }) => {
  const scripts: string[] = []
  page.on('response', (response) => {
    if (/\/_next\/static\/chunks\/.+\.js$/.test(response.url())) scripts.push(response.url())
  })
  for (const path of ['/', '/booking', '/events'])
    await page.goto(path, { waitUntil: 'networkidle' })
  expect(scripts.length).toBeGreaterThan(5)

  const texts = await Promise.all(
    [...new Set(scripts)].map(async (url) => (await page.request.get(url)).text()),
  )
  const has = (words: string) => texts.filter((text) => text.includes(words)).length
  expect(has(ui.booking.send)).toBe(1)
  for (const words of [ui.dashboard.question, ui.letter.title, ui.notifications.open]) {
    expect(has(words), words).toBe(0)
  }
})
