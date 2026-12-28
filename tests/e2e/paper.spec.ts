import { expect, test } from '@playwright/test'

import { renewSite } from './renew-site'

// The recorder looks through the whole page, and the browser loads what it would have skipped.
test.use({ trace: 'off' })

test.beforeAll(renewSite)

test('all colors of paper are one picture, and the dark one waits for the footer', async ({
  page,
  isMobile,
}) => {
  const tiles = new Set<string>()
  page.on('request', (request) => {
    const [, tile] = /\/(tile-[a-z-]+)\./.exec(request.url()) ?? []
    if (tile) tiles.add(tile)
  })
  const size = isMobile ? '-phone' : ''
  await page.goto('/', { waitUntil: 'networkidle' })
  expect([...tiles]).toEqual([`tile-light${size}`])

  await page.locator('footer').scrollIntoViewIfNeeded()
  await expect.poll(() => [...tiles]).toEqual([`tile-light${size}`, `tile-dark${size}`])
})
