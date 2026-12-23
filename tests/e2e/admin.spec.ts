import { expect, test, type Page } from '@playwright/test'

import { admin, jpeg } from '../fixtures'
import { photoFromPhone } from '../photo-from-phone'

import { accessHeaders } from './access'

async function signIn(page: Page, email: string) {
  await page.setExtraHTTPHeaders(await accessHeaders(page.request, email))
}

test('a photo from a phone is published upright and without coordinates', async ({
  page,
  playwright,
  baseURL,
}, testInfo) => {
  const blockedByPolicy: string[] = []
  page.on('console', (message) => {
    if (/content security policy/i.test(message.text())) blockedByPolicy.push(message.text())
  })
  await signIn(page, admin.email)

  // Phones and people name files in Russian, with spaces.
  const name = `Моё фото ${testInfo.project.name}.jpg`
  await page.goto('/admin/collections/media/create')
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
  await page.locator('input[type="file"]').setInputFiles({
    name,
    mimeType: 'image/jpeg',
    buffer: photoFromPhone({ secret: 'GPS 41.6168N', orientation: 6 }),
  })
  await page.getByLabel('Что на фото').fill('Кисти на столе')
  await page.locator('#action-save').click()
  await expect(page).toHaveURL(/\/admin\/collections\/media\/\d+/)

  const url = `/api/media/file/${encodeURIComponent(name)}`
  const visitor = await playwright.request.newContext({ baseURL })
  const file = await visitor.get(url)
  expect(file.status()).toBe(200)
  expect(file.headers()['content-type']).toBe('image/jpeg')
  expect((await file.body()).includes('GPS')).toBe(false)
  await visitor.dispose()

  // The stored picture is 16 by 8 and lies on its side.
  const size = await page.evaluate(async (src) => {
    const image = new Image()
    image.src = src
    await image.decode()
    return [image.naturalWidth, image.naturalHeight]
  }, url)
  expect(size).toEqual([8, 16])

  expect(blockedByPolicy).toEqual([])
})

test('the main place of a photo is set with a finger, a mouse or arrows', async ({
  page,
  hasTouch,
}) => {
  await signIn(page, admin.email)
  await page.goto('/admin/collections/media/create')
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name: 'point.jpg', mimeType: 'image/jpeg', buffer: jpeg })

  const photo = page.getByRole('button', { name: /Главное место/ })
  await expect(photo).toHaveAccessibleName(/50% слева, 50% сверху/)
  // The picture is 16 by 8 pixels, so only the horizontal position is exact.
  const position = { x: 4, y: 1 }
  await (hasTouch ? photo.tap({ position }) : photo.click({ position }))
  await expect(photo).toHaveAccessibleName(/25% слева, [12]\d% сверху/)
  await photo.press('ArrowRight')

  await page.getByLabel('Что на фото').fill('Кисти на столе')
  await page.locator('#action-save').click()
  await expect(page).toHaveURL(/\/admin\/collections\/media\/\d+/)
  await page.reload()
  await expect(photo).toHaveAccessibleName(/30% слева, [12]\d% сверху/)
})

test('an editor works with photos but not with accounts', async ({ page }, testInfo) => {
  const email = `${testInfo.project.name}@example.com`
  await signIn(page, admin.email)
  await page.goto('/admin/collections/users/create')
  await page.getByLabel('Почта Google').fill(email)
  await page.locator('#action-save').click()
  await expect(page).toHaveURL(/\/admin\/collections\/users\/\d+/)

  await signIn(page, email)
  await page.goto('/admin')
  await expect(page.locator('a[href="/admin/collections/media"]').first()).toBeAttached()
  await expect(page.locator('a[href="/admin/collections/users"]')).toHaveCount(0)
  await expect(page.getByTitle('Выйти')).toHaveAttribute('href', '/cdn-cgi/access/logout')
  await page.goto('/admin/account')
  await expect(page.getByLabel('Почта Google')).toHaveValue(email)
})

test('a person without an account is told so', async ({ page }) => {
  await signIn(page, 'stranger@example.com')
  await page.goto('/admin')

  await expect(page.getByText('Для этой почты нет аккаунта')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Войти с другой почтой' })).toBeVisible()
})
