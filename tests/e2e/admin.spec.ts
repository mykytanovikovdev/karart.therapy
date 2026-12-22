import { expect, test } from '@playwright/test'

const editor = { email: 'editor@example.com', password: 'made-up-password' }

test('admin panel lets an editor in and keeps visitors out', async ({ page, request }) => {
  // Works only while the database has no users, so the second project skips it.
  await request.post('/api/users/first-register', { data: editor })

  await page.goto('/admin')
  await expect(page).toHaveURL(/\/admin\/login/)

  await page.locator('#field-email').fill(editor.email)
  await page.locator('#field-password').fill(editor.password)
  await page.locator('button[type="submit"]').click()

  await expect(page).toHaveURL(/\/admin$/)
  await page.goto('/admin/collections/media')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('anonymous API requests cannot read accounts', async ({ request }) => {
  const response = await request.get('/api/users')
  expect(response.status()).toBe(403)
})
