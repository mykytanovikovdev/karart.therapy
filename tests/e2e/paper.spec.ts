import type { Page } from '@playwright/test'

import { renewSite } from './renew-site'
import { expect, test } from './visitor'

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

/** Every kind of paper on the page as an empty square, seven in a row: the average color and the range of the grain. */
async function lookAtPapers(page: Page) {
  const count = await page.evaluate(() => {
    const papers = new Set<string>()
    for (const element of document.querySelectorAll('body, body *')) {
      for (const pseudo of [null, '::before', '::after']) {
        const style = getComputedStyle(element, pseudo)
        if (style.backgroundImage.includes('data:image/webp')) {
          papers.add(
            `background-image: ${style.backgroundImage}; background-size: ${style.backgroundSize};` +
              `background-blend-mode: ${style.backgroundBlendMode}`,
          )
        }
      }
    }
    const board = document.createElement('div')
    board.style.cssText = 'position: fixed; inset: 0; z-index: 1000; background: #fff'
    for (const [index, paper] of [...papers].entries()) {
      const square = document.createElement('div')
      square.style.cssText = `position: absolute; left: ${(index % 7) * 50}px; top: ${Math.floor(index / 7) * 50}px; width: 50px; height: 50px; ${paper}`
      board.appendChild(square)
    }
    document.body.appendChild(board)
    return papers.size
  })
  const clip = { x: 0, y: 0, width: 350, height: 350 }
  const picture = (await page.screenshot({ clip })).toString('base64')
  return page.evaluate(
    async ([source, amount]) => {
      const image = new Image()
      image.src = `data:image/png;base64,${source}`
      await image.decode()
      const size = image.naturalWidth / 7
      const canvas = new OffscreenCanvas(size * 7, size * 7)
      const context = canvas.getContext('2d')
      context?.drawImage(image, 0, 0)
      return Array.from({ length: amount }, (_, index) => {
        const corner = [(index % 7) * size, Math.floor(index / 7) * size] as const
        const pixels = context?.getImageData(...corner, size, size).data ?? []
        const [red, green, blue] = [0, 1, 2].map((channel) =>
          [...pixels].filter((_value, at) => at % 4 === channel),
        ) as [number[], number[], number[]]
        const average = (values: number[]) =>
          values.reduce((sum, value) => sum + value, 0) / values.length
        return {
          color: [average(red), average(green), average(blue)],
          grain: Math.max(...green) - Math.min(...green),
        }
      })
    },
    [picture, count] as const,
  )
}

test('paper has its grain and color before the pictures come', async ({ page }) => {
  for (const path of ['/', '/methods/cards', '/prices']) {
    await page.route(/\.webp$/, (route) => route.abort())
    await page.goto(path)
    const before = await lookAtPapers(page)
    await page.unroute(/\.webp$/)
    await page.goto(path, { waitUntil: 'networkidle' })
    const after = await lookAtPapers(page)

    expect(before.length).toBeGreaterThan(2)
    expect(after).toHaveLength(before.length)
    for (const [index, { color, grain }] of before.entries()) {
      expect(grain).toBeGreaterThan(4)
      const shifts = color.map((level, channel) => level - (after[index]?.color[channel] ?? 0))
      expect(Math.max(...shifts.map(Math.abs))).toBeLessThan(2)
    }
  }
})

test('the sheets of the prices have their outline before the mask comes', async ({ page }) => {
  await page.route(/\.webp$/, (route) => route.abort())
  await page.goto('/prices')
  const outlines = await page
    .locator('main section > div:first-child')
    .evaluateAll((papers) => papers.map((paper) => getComputedStyle(paper, '::before').clipPath))
  expect(outlines.filter((outline) => outline.split(',').length > 20)).toHaveLength(2)
})

test('the space past the ends of the page has the color of the paper', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(251, 249, 244)')
})

test.describe('a torn sheet', () => {
  const pages = ['/', '/art-therapy', '/methods/clay']

  test('has its shape and color before the picture comes', async ({ page }) => {
    await page.route(/\.webp$/, (route) => route.abort())
    for (const path of pages) {
      await page.goto(path)
      const sheets = await page.locator('picture:visible').evaluateAll((pictures) =>
        pictures.map((picture) => {
          const { clipPath, backgroundImage } = getComputedStyle(picture, '::before')
          return { points: clipPath.split(',').length, backgroundImage }
        }),
      )
      expect(sheets.length).toBeGreaterThan(2)
      for (const { points, backgroundImage } of sheets) {
        expect(points).toBeGreaterThan(20)
        expect(backgroundImage).toContain('data:image/webp')
      }
    }
  })

  test('has a shape that lies on the paper of the picture', async ({ page }) => {
    for (const path of pages) {
      await page.goto(path)
      const sheets = await page.locator('picture:visible').evaluateAll((pictures) =>
        Promise.all(
          pictures.map(async (picture) => {
            const wide = picture.querySelector('source')?.srcset.split(' ')[0]
            const image = new Image()
            image.src = (innerWidth < 760 ? picture.querySelector('img')?.src : wide) ?? ''
            await image.decode()
            const canvas = new OffscreenCanvas(image.naturalWidth, image.naturalHeight)
            const context = canvas.getContext('2d')
            context?.drawImage(image, 0, 0)
            const points = [
              ...getComputedStyle(picture, '::before').clipPath.matchAll(
                /([\d.]+)(?:%|px) ([\d.]+)%/g,
              ),
            ].map(([, x, y]) => [Number(x) / 100, Number(y) / 100] as const)
            const bare = points.filter(([x, y]) => {
              const { width, height } = canvas
              const at = [Math.min(x * width, width - 1), y * height] as const
              return (context?.getImageData(...at, 1, 1).data[3] ?? 0) < 200
            })
            return { src: image.src, points: points.length, bare: bare.length }
          }),
        ),
      )
      expect(sheets.length).toBeGreaterThan(2)
      expect(sheets.filter(({ points, bare }) => points < 20 || bare > points / 20)).toEqual([])
    }
  })
})
