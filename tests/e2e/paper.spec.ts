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

test.describe('a torn sheet', () => {
  const pages = ['/', '/art-therapy', '/methods/clay']

  test('has its shape and color before the picture comes', async ({ page }) => {
    await page.route(/\.webp$/, (route) => route.abort())
    for (const path of pages) {
      await page.goto(path)
      const sheets = await page.locator('picture:visible').evaluateAll((pictures) =>
        pictures.map((picture) => {
          const { clipPath, backgroundColor } = getComputedStyle(picture, '::before')
          return { points: clipPath.split(',').length, backgroundColor }
        }),
      )
      expect(sheets.length).toBeGreaterThan(2)
      for (const { points, backgroundColor } of sheets) {
        expect(points).toBeGreaterThan(20)
        expect(backgroundColor).toMatch(/^rgb\(/)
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
