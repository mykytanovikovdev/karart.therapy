import { expect, test, type Page } from '@playwright/test'

import { admin, editor } from '../fixtures'
import { photoFromPhone } from '../photo-from-phone'

async function signIn(page: Page, { email, password }: { email: string; password: string }) {
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/admin\/login/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
  await page.locator('#field-email').fill(email)
  await page.locator('#field-password').fill(password)
  await page.getByRole('button', { name: 'Войти' }).click()
  await expect(page).toHaveURL(/\/admin$/)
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
  await signIn(page, admin)

  // Phones and people name files in Russian, with spaces.
  const name = `Моё фото ${testInfo.project.name}.jpg`
  await page.goto('/admin/collections/media/create')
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

test('an editor works with photos but not with accounts', async ({ page, browser }, testInfo) => {
  const { origin } = new URL(testInfo.project.use.baseURL ?? '')
  await signIn(page, admin)
  const account = { ...editor, email: `${testInfo.project.name}@example.com` }
  const created = await page.request.post('/api/users', { data: account, headers: { origin } })
  expect(created.status()).toBe(201)

  const context = await browser.newContext()
  const editorPage = await context.newPage()
  await signIn(editorPage, account)
  await expect(editorPage.locator('a[href="/admin/collections/media"]').first()).toBeAttached()
  await expect(editorPage.locator('a[href="/admin/collections/users"]')).toHaveCount(0)
  await editorPage.goto('/admin/account')
  await expect(editorPage.locator('#field-email')).toHaveValue(account.email)
  await context.close()
})
