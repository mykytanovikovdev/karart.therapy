import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'

import { listedPages } from './listed-pages'
import { renewSite } from './renew-site'
import { expect, test } from './visitor'

const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']

/** Every mistake as a line: the rule and the element. */
async function mistakes(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).withTags(RULES).analyze()
  return violations.flatMap(({ id, nodes }) =>
    nodes.map(({ target }) => `${id}: ${target.join(' ')}`),
  )
}

test.beforeAll(renewSite)

// Text that is still fading in has no contrast yet.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

test('every page can be used with a screen reader', async ({ page, request }) => {
  const pages = await listedPages(request)
  expect(pages.length).toBeGreaterThan(10)
  for (const path of [...pages, '/nothing-here']) {
    await page.goto(path)
    expect.soft(await mistakes(page), path).toEqual([])
  }
})

test('so can the menu of a phone', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'A wide screen shows all the links at once.')
  await page.goto('/')
  await page.getByRole('button', { name: 'Меню' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(await mistakes(page)).toEqual([])
})

test('so can the form with mistakes', async ({ page }) => {
  await page.goto('/booking')
  await page.getByRole('button', { name: 'Отправить' }).click()
  await expect(page.locator('[aria-invalid="true"]').first()).toBeVisible()
  expect(await mistakes(page)).toEqual([])
})

test('so can a photo shown whole', async ({ page, request }) => {
  const event = (await listedPages(request)).find((path) => path.startsWith('/events/'))
  await page.goto(String(event))
  await page
    .getByRole('link', { name: /^Открыть фото целиком/ })
    .first()
    .click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(await mistakes(page)).toEqual([])
})
