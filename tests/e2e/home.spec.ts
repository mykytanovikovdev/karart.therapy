import { readdirSync, readFileSync } from 'node:fs'

import type { Page } from '@playwright/test'

import { expectPhotos, structuredData } from './pages'
import { renewSite } from './renew-site'
import { expect, test } from './visitor'

test.beforeAll(renewSite)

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
