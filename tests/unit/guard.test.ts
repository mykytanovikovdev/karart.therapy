import { describe, expect, it } from 'vitest'

import { SEND_REQUEST_PATH } from '@/lib/paths'
import { guard } from '@/security/guard'
import { MAX_ANONYMOUS_BODY, MAX_EDITOR_BODY } from '@/security/limits'

interface Options {
  method?: string
  host?: string
  /** `null` sends no header, as a program would. */
  origin?: string | null
  bodySize?: number | 'unknown'
  signedIn?: boolean
  headers?: Record<string, string>
}

/** Status of the rejection, or 'passed'. */
async function send(path: string, options: Options = {}) {
  const { bodySize, host = 'example.com', origin = `https://${host}`, signedIn = false } = options
  const headers = new Headers(options.headers)
  if (origin !== null) headers.set('origin', origin)
  if (typeof bodySize === 'number') headers.set('content-length', String(bodySize))

  const request = new Request(`https://${host}${path}`, {
    method: options.method ?? (bodySize === undefined ? 'GET' : 'POST'),
    headers,
    body: bodySize === undefined ? undefined : 'x',
  })
  const rejection = await guard(request, () => Promise.resolve(signedIn))
  // The point of the guard: nothing is read from the request before the decision.
  expect(request.bodyUsed).toBe(false)
  return rejection?.status ?? 'passed'
}

it.each([false, true])('nobody renders a page anew, signed in: %s', async (signedIn) => {
  const headers = { 'x-prerender-revalidate': 'any value' }
  expect(await send('/about', { headers, signedIn })).toBe(400)
})

it.each([false, true])(
  'nobody renews the whole site from outside, signed in: %s',
  async (signedIn) => {
    for (const path of [
      '/api/renew-site',
      '/api//renew-site/',
      '/api/%72enew-site',
      '/api/renew-site/x',
    ]) {
      expect(await send(path, { signedIn, bodySize: 0 })).toBe(404)
    }
  },
)

describe('visitors', () => {
  it.each([
    '/',
    '/services',
    '/administration',
    '/apiary',
    '/api/media/file/photo.jpg',
    '/api/documents/file/consent.pdf',
  ])('can open %s', async (path) => {
    expect(await send(path)).toBe('passed')
  })

  it.each([
    '/admin',
    '/admin/login',
    '//admin',
    '/%61dmin/',
    '/api',
    '/api/users/me',
    '/api/users/login',
    '/api/users/first-register',
    '/api/requests',
    '/api/requests/1',
    '/api/media?limit=0&depth=10',
    '//api/users',
    '/%61pi/users',
    '/api/users/',
    '/api/media/file',
    '/api/documents',
    '/api/users/file/1',
    '/api/media/file/../../users',
    '/api/media/file/%2e%2e%2f%2e%2e%2fusers',
  ])('cannot reach %s', async (path) => {
    expect(await send(path)).toBe(403)
    expect(await send(path, { bodySize: 10 })).toBe(403)
    expect(await send(path, { signedIn: true })).toBe('passed')
  })

  it('can send something only to the address of the form', async () => {
    expect(await send(SEND_REQUEST_PATH, { bodySize: 10 })).toBe('passed')
    for (const path of ['/', '/booking', '/contacts', `${SEND_REQUEST_PATH}/other`]) {
      expect(await send(path, { bodySize: 10 })).toBe(403)
    }
    for (const method of ['PUT', 'PATCH', 'DELETE']) {
      expect(await send(SEND_REQUEST_PATH, { method })).toBe(403)
    }
  })

  it('cannot change a published file', async () => {
    expect(await send('/api/media/file/photo.jpg', { method: 'DELETE' })).toBe(403)
  })
})

describe('everybody', () => {
  it.each([
    '/_next/data/build/api/media.json',
    '//_next/data/build/api',
    '/%5fnext/data/build/api',
  ])('cannot go around the rules through %s', async (path) => {
    expect(await send(path)).toBe(404)
    expect(await send(path, { signedIn: true })).toBe(404)
  })

  it('cannot use unusual methods or broken addresses', async () => {
    expect(await send('/', { method: 'PROPFIND', signedIn: true })).toBe(405)
    expect(await send('/%E0%A4%A', { signedIn: true })).toBe(400)
  })
})

describe('the technical address', () => {
  it.each(['site.account.workers.dev', 'SITE.ACCOUNT.WORKERS.DEV', 'site.account.workers.dev.'])(
    'opens only through Cloudflare Access: %s',
    async (host) => {
      for (const path of ['/', '/admin', '/api/media/file/photo.jpg']) {
        expect(await send(path, { host })).toBe(403)
        expect(await send(path, { host, signedIn: true })).toBe('passed')
      }
      expect(await send(SEND_REQUEST_PATH, { host, bodySize: 10 })).toBe(403)
    },
  )

  it('is not confused with a similar domain', async () => {
    expect(await send('/', { host: 'site.workers.dev.example.com' })).toBe('passed')
  })
})

describe('changes from other sites', () => {
  // Cloudflare Access recognizes a person by a cookie, which browsers send from other sites, too.
  it.each([
    'https://evil.com',
    'https://example.com.evil.com',
    'https://example.com:8443',
    'http://example.com',
    'null',
  ])('are refused: %s', async (origin) => {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      expect(await send('/api/media/1', { method, origin, signedIn: true })).toBe(403)
    }
    expect(await send(SEND_REQUEST_PATH, { bodySize: 10, origin })).toBe(403)
  })

  it('are refused without an origin, reading is not', async () => {
    expect(await send('/api/media', { bodySize: 10, origin: null, signedIn: true })).toBe(403)
    expect(await send('/api/media', { origin: null, signedIn: true })).toBe('passed')
  })
})

describe('request size', () => {
  it('is small for visitors', async () => {
    expect(await send(SEND_REQUEST_PATH, { bodySize: MAX_ANONYMOUS_BODY })).toBe('passed')
    expect(await send(SEND_REQUEST_PATH, { bodySize: MAX_ANONYMOUS_BODY + 1 })).toBe(413)
  })

  it('fits one photo for an editor and no more', async () => {
    const upload = { signedIn: true, bodySize: MAX_EDITOR_BODY }
    expect(await send('/api/media', upload)).toBe('passed')
    expect(await send('/api/media', { ...upload, bodySize: MAX_EDITOR_BODY + 1 })).toBe(413)
  })

  it('must be known in advance', async () => {
    expect(await send(SEND_REQUEST_PATH, { bodySize: 'unknown' })).toBe(411)
    expect(await send('/api/media', { bodySize: 'unknown', signedIn: true })).toBe(411)
  })
})
