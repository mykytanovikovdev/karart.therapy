import { SEND_REQUEST_PATH } from '@/lib/paths'
import { MAX_ANONYMOUS_BODY, MAX_EDITOR_BODY } from '@/security/limits'

import { admin } from '../fixtures'

import { accessCookie, accessHeaders, changeHeaders } from './access'
import { sentMessages } from './telegram'
import { expect, test } from './visitor'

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

test('the cookie of Access opens neither the admin panel nor the API', async ({ request }) => {
  const { name, value } = await accessCookie(request)
  const headers = { cookie: `${name}=${value}` }
  for (const path of ['/admin', '/api/users/me', '/api/preview/on?path=/']) {
    expect((await request.get(path, { headers, maxRedirects: 0 })).status(), path).toBe(403)
  }
})

test('a sign-in is reported in Telegram', async ({ request, baseURL }) => {
  const email = 'newcomer@example.com'
  const data = { email, role: 'editor' }
  const created = await request.post('/api/users', {
    data,
    headers: await changeHeaders(request, baseURL),
  })
  expect(created.ok()).toBe(true)

  const headers = { ...(await accessHeaders(request, email)), 'user-agent': 'Windows NT 10.0' }
  expect((await request.get('/api/users/me', { headers })).ok()).toBe(true)
  const start = `Вход в админку сайта: ${email}\nУстройство: Windows\nСтрана: Грузия\n`
  const isReported = async () =>
    (await sentMessages(request)).some(({ text }) => text.startsWith(start))
  await expect.poll(isReported).toBe(true)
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

test('large requests are turned away', async ({ request, baseURL }) => {
  const headers = { origin: String(baseURL) }
  const signedIn = { ...headers, ...(await accessHeaders(request, admin.email)) }
  const data = (size: number) => Buffer.alloc(size)
  const post = async (path: string, options: { data: Buffer; headers: Record<string, string> }) =>
    (await request.post(path, options)).status()

  const forVisitors = { data: data(MAX_ANONYMOUS_BODY + 1), headers }
  expect(await post(SEND_REQUEST_PATH, forVisitors)).toBe(413)
  const stranger = { ...headers, ...(await accessHeaders(request, 'stranger@example.com')) }
  expect(await post('/api/media', { ...forVisitors, headers: stranger })).toBe(413)
  const forEditors = { data: data(MAX_EDITOR_BODY + 1), headers: signedIn }
  expect(await post('/api/media', forEditors)).toBe(413)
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
      'strict-transport-security': 'max-age=31536000; includeSubDomains',
      'x-content-type-options': 'nosniff',
    })
    expect(response.headers()['content-security-policy']).not.toContain('unsafe-eval')
    expect(response.headers()['x-powered-by']).toBeUndefined()
  }
})

// The headers make Next.js answer 304 and 200 to a page that does not exist.
for (const [name, headers] of [
  ['openly', {}],
  ['as a page that has not changed', { 'if-none-match': '*' }],
  [
    'as loading in advance',
    { rsc: '1', 'next-router-prefetch': '1', 'next-router-segment-prefetch': '/_tree' },
  ],
] as const) {
  test(`inventing addresses is stopped: ${name}`, async ({ request }) => {
    const statuses: number[] = []
    // The limit is counted by the clock: a new minute may begin in the middle.
    for (let index = 0; index < 70 && !statuses.includes(429); index += 1) {
      const path = `/methods/invented-${index}`
      statuses.push((await request.get(path, { headers })).status())
    }
    expect(statuses[0]).not.toBe(429)
    expect(statuses.at(-1)).toBe(429)

    expect((await request.get('/methods')).status()).toBe(200)
    const neighbour = { 'cf-connecting-ip': '198.51.100.7' }
    expect((await request.get('/methods/invented', { headers: neighbour })).status()).toBe(404)
    const signedIn = await accessHeaders(request, admin.email)
    expect((await request.get('/admin', { headers: signedIn })).status()).toBe(200)
    const { name, value } = await accessCookie(request)
    const cookie = `${name}=${value}`
    expect((await request.get('/methods/invented')).status()).toBe(429)
    expect((await request.get('/methods/invented', { headers: { cookie } })).status()).toBe(404)
  })
}
