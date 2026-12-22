import { expect, test } from '@playwright/test'

import { editor } from './editor'

test('an editor signs in, uploads a photo and visitors can see it', async ({
  page,
  playwright,
  baseURL,
}, testInfo) => {
  const blockedByPolicy: string[] = []
  page.on('console', (message) => {
    if (/content security policy/i.test(message.text())) blockedByPolicy.push(message.text())
  })

  await page.goto('/admin')
  await expect(page).toHaveURL(/\/admin\/login/)
  await page.locator('#field-email').fill(editor.email)
  await page.locator('#field-password').fill(editor.password)
  await page.locator('button[type="submit"]').click()
  await expect(page).toHaveURL(/\/admin$/)

  // Phones and people name files in Russian, with spaces.
  const name = `Моё фото ${testInfo.project.name}.png`
  await page.goto('/admin/collections/media/create')
  await page.locator('input[type="file"]').setInputFiles({
    name,
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64',
    ),
  })
  await page.locator('#field-alt').fill('A pixel')
  await page.locator('#action-save').click()
  await expect(page).toHaveURL(/\/admin\/collections\/media\/\d+/)

  const visitor = await playwright.request.newContext({ baseURL })
  const file = await visitor.get(`/api/media/file/${encodeURIComponent(name)}`)
  expect(file.status()).toBe(200)
  expect(file.headers()['content-type']).toBe('image/png')
  await visitor.dispose()

  expect(blockedByPolicy).toEqual([])
})
