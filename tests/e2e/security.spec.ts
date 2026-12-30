import { expect, test } from '@playwright/test'

import { SEND_REQUEST_PATH } from '@/lib/paths'

import { admin } from '../fixtures'

import { accessHeaders } from './access'

test('visitors cannot open the admin panel or the API', async ({ request }) => {
  for (const path of ['/admin', '/api/users', '/api/requests', '/api/media?limit=0&depth=10']) {
    expect((await request.get(path)).status()).toBe(403)
  }
})

test('there is no way in with a password', async ({ request, baseURL }) => {
  const data = { email: admin.email, password: 'made-up-password' }
  const headers = { origin: String(baseURL) }
  const signedIn = { ...headers, ...(await accessHeaders(request, admin.email)) }

  for (const action of ['login', 'first-register', 'forgot-password', 'reset-password']) {
    const path = `/api/users/${action}`
    expect((await request.post(path, { data, headers })).status()).toBe(403)
    expect((await request.post(path, { data, headers: signedIn })).ok()).toBe(false)
  }
})

test('a forged identity is refused', async ({ request }) => {
  const real = await accessHeaders(request, admin.email)
  const [header, , signature] = (real['cf-access-jwt-assertion'] ?? '').split('.')
  const claims = Buffer.from(JSON.stringify({ email: admin.email })).toString('base64url')

  for (const headers of [
    { 'cf-access-jwt-assertion': `${header}.${claims}.${signature}` },
    { 'cf-access-authenticated-user-email': admin.email },
    await accessHeaders(request, admin.email, 'another-application'),
  ]) {
    expect((await request.get('/api/users', { headers })).status()).toBe(403)
  }
  expect((await request.get('/api/users', { headers: real })).status()).toBe(200)
})

test('another site cannot make changes for a signed-in person', async ({ request }) => {
  const headers = await accessHeaders(request, admin.email)
  const data = { email: 'intruder@example.com', role: 'admin' }

  for (const origin of ['https://evil.com', 'null']) {
    const response = await request.post('/api/users', { data, headers: { ...headers, origin } })
    expect(response.status()).toBe(403)
  }
})

test('the data addresses of Next.js are not a way around the guard', async ({ request }) => {
  const buildId = (await (await request.get('/BUILD_ID')).text()).trim()

  for (const path of ['media', 'users/me']) {
    const response = await request.get(`/_next/data/${buildId}/api/${path}.json`)
    expect(response.status()).toBe(404)
  }
})

test('large requests from visitors are turned away', async ({ request, baseURL }) => {
  const headers = { origin: String(baseURL) }
  const data = 'x'.repeat(1024 * 1024)
  expect((await request.post(SEND_REQUEST_PATH, { data, headers })).status()).toBe(413)
  expect((await request.post('/', { data, headers })).status()).toBe(403)

  const file = { name: 'big.png', mimeType: 'image/png', buffer: Buffer.alloc(5 * 1024 * 1024) }
  expect((await request.post('/api/media', { multipart: { file }, headers })).status()).toBe(403)
})

test('pages carry security headers', async ({ request }) => {
  const headers = await accessHeaders(request, admin.email)

  for (const path of ['/', '/admin']) {
    const response = await request.get(path, { headers })
    expect(response.status()).toBe(200)
    expect(response.headers()).toMatchObject({
      'content-security-policy': expect.stringMatching(
        /default-src 'self'.*frame-ancestors 'none'/,
      ),
      'strict-transport-security': expect.any(String),
      'x-content-type-options': 'nosniff',
    })
    expect(response.headers()['content-security-policy']).not.toContain('unsafe-eval')
    expect(response.headers()['x-powered-by']).toBeUndefined()
  }
})

test('somebody who invents addresses is stopped, and the site stays open', async ({ request }) => {
  const headers = { 'cf-connecting-ip': '203.0.113.250' }
  const statuses: number[] = []
  // The limit is counted by the clock: a new minute may begin in the middle.
  for (let index = 0; index < 70 && !statuses.includes(429); index += 1) {
    statuses.push((await request.get(`/methods/invented-${index}`, { headers })).status())
  }
  expect(statuses[0]).toBe(404)
  expect(statuses.at(-1)).toBe(429)

  expect((await request.get('/methods', { headers })).status()).toBe(200)
  expect((await request.get('/methods/invented')).status()).toBe(404)
})
