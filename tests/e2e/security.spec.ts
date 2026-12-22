import { expect, test } from '@playwright/test'

import { editor } from '../fixtures'

const login = '/api/users/login'

test('visitors cannot read accounts or list files', async ({ request }) => {
  expect((await request.get('/api/users')).status()).toBe(403)
  expect((await request.get('/api/media?limit=0&depth=10')).status()).toBe(403)
})

test('nobody can register the first account from outside', async ({ request }) => {
  const response = await request.post('/api/users/first-register', { data: editor })
  expect(response.status()).toBe(404)
})

test('the data addresses of Next.js are not a way around the guard', async ({ request }) => {
  const buildId = (await (await request.get('/BUILD_ID')).text()).trim()
  const data = `/_next/data/${buildId}/api`

  expect((await request.get(`${data}/media.json`)).status()).toBe(404)
  expect((await request.get(`${data}/users/me.json`)).status()).toBe(404)
  expect((await request.post(`${data}/users/login.json`, { data: editor })).status()).toBe(404)
})

test('large requests from visitors are turned away', async ({ request }) => {
  const password = 'x'.repeat(1024 * 1024)
  const response = await request.post(login, { data: { ...editor, password } })
  expect(response.status()).toBe(413)

  const file = { name: 'big.png', mimeType: 'image/png', buffer: Buffer.alloc(5 * 1024 * 1024) }
  expect((await request.post('/api/media', { multipart: { file } })).status()).toBe(403)
})

test('password guessing is slowed down', async ({ request }, testInfo) => {
  // Every project uses its own address, otherwise the limit would leak into other tests.
  const headers = { 'cf-connecting-ip': `203.0.113.${testInfo.project.name === 'phone' ? 1 : 2}` }
  const statuses: number[] = []
  for (let attempt = 0; attempt < 14; attempt += 1) {
    const data = { email: 'nobody@example.com', password: 'wrong' }
    statuses.push((await request.post(login, { data, headers })).status())
  }

  expect(statuses.slice(0, 5)).toEqual([401, 401, 401, 401, 401])
  expect(statuses.at(-1)).toBe(429)
})

test('pages carry security headers', async ({ request }) => {
  for (const path of ['/', '/admin/login']) {
    const headers = (await request.get(path)).headers()

    expect(headers['content-security-policy']).toContain("default-src 'self'")
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'")
    expect(headers['content-security-policy']).not.toContain('unsafe-eval')
    expect(headers['strict-transport-security']).toBeDefined()
    expect(headers['x-content-type-options']).toBe('nosniff')
    expect(headers['x-powered-by']).toBeUndefined()
  }
})

test('sign-in keeps the session token out of scripts', async ({ request }) => {
  const response = await request.post(login, { data: editor })
  expect(response.status()).toBe(200)
  expect(await response.json()).not.toHaveProperty('token')
  expect(response.headers()['set-cookie']).toMatch(/payload-token=.*HttpOnly.*SameSite=Strict/i)
})
