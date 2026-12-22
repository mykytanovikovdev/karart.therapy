import { beforeEach, describe, expect, it, vi } from 'vitest'

import { guard, type GuardContext } from '@/security/guard'
import { MAX_ANONYMOUS_BODY, MAX_EDITOR_BODY } from '@/security/limits'

import { makeToken, payloadSecret } from '../session-token'

const passedAccess = vi.fn<GuardContext['passedAccess']>()
const allowAuthAttempt = vi.fn<GuardContext['allowAuthAttempt']>()
const allowAdminRequest = vi.fn<GuardContext['allowAdminRequest']>()

interface Options {
  method?: string
  bodySize?: number | 'unknown'
  signedIn?: boolean
  ip?: string
  host?: string
}

/** Status of the rejection, or 'passed'. */
async function send(path: string, { method, bodySize, signedIn, ip, host }: Options = {}) {
  const headers = new Headers({ 'cf-connecting-ip': ip ?? '203.0.113.7' })
  if (signedIn) headers.set('cookie', `payload-token=${makeToken()}`)
  if (typeof bodySize === 'number') headers.set('content-length', String(bodySize))

  const request = new Request(`https://${host ?? 'example.com'}${path}`, {
    method: method ?? (bodySize === undefined ? 'GET' : 'POST'),
    headers,
    body: bodySize === undefined ? undefined : 'x',
  })
  const rejection = await guard(request, {
    payloadSecret,
    passedAccess,
    allowAuthAttempt,
    allowAdminRequest,
  })
  // The point of the guard: nothing is read from the request before the decision.
  expect(request.bodyUsed).toBe(false)
  return rejection?.status ?? 'passed'
}

beforeEach(() => {
  passedAccess.mockReset().mockResolvedValue(false)
  allowAuthAttempt.mockReset().mockResolvedValue(true)
  allowAdminRequest.mockReset().mockResolvedValue(true)
})

describe('visitors', () => {
  it.each(['/', '/services', '/admin', '/admin/login', '/api/users/me'])(
    'can open %s',
    async (path) => {
      expect(await send(path)).toBe('passed')
    },
  )

  it('can download a published file but not list files', async () => {
    expect(await send('/api/media/file/photo.jpg')).toBe('passed')
    expect(await send('/api/media')).toBe(403)
    expect(await send('/api/media/1')).toBe(403)
    expect(await send('/api/media/file/photo.jpg', { method: 'DELETE' })).toBe(403)
  })

  it.each([
    '/api/users',
    '/api/media?limit=0&depth=10',
    '/api/access',
    '/api',
    '//api/users',
    '/%61pi/users',
    '/api/users/',
    '/api/media/file/../../users',
    '/api/media/file/%2e%2e%2f%2e%2e%2fusers',
  ])('cannot reach %s', async (path) => {
    expect(await send(path)).toBe(403)
  })

  it.each([
    '/_next/data/build/api/media.json',
    '//_next/data/build/api',
    '/%5fnext/data/build/api',
  ])('cannot go around the rules through %s', async (path) => {
    expect(await send(path)).toBe(404)
    expect(await send(path, { signedIn: true })).toBe(404)
  })

  it('cannot create the first account, even signed in', async () => {
    expect(await send('/api/users/first-register', { bodySize: 10 })).toBe(404)
    expect(await send('/api//users/first-register/', { bodySize: 10 })).toBe(404)
    expect(await send('/api/users/first-register', { bodySize: 10, signedIn: true })).toBe(404)
  })

  it('cannot use unusual methods or broken addresses', async () => {
    expect(await send('/', { method: 'PROPFIND' })).toBe(405)
    expect(await send('/%E0%A4%A')).toBe(400)
  })
})

describe('the technical address', () => {
  it.each(['site.account.workers.dev', 'SITE.ACCOUNT.WORKERS.DEV', 'site.account.workers.dev.'])(
    'opens only through Cloudflare Access: %s',
    async (host) => {
      for (const path of ['/', '/admin/login', '/api/media/file/photo.jpg']) {
        expect(await send(path, { host, signedIn: true })).toBe(403)
      }
      passedAccess.mockResolvedValue(true)
      expect(await send('/admin/login', { host })).toBe('passed')
      // Access opens the door, the other rules still apply.
      expect(await send('/api/users', { host })).toBe(403)
    },
  )

  it('is not confused with a similar domain', async () => {
    expect(await send('/', { host: 'site.workers.dev.example.com' })).toBe('passed')
  })
})

describe('request size', () => {
  it('is small for visitors on every address', async () => {
    const over = MAX_ANONYMOUS_BODY + 1

    expect(await send('/api/users/login', { bodySize: MAX_ANONYMOUS_BODY })).toBe('passed')
    expect(await send('/api/users/login', { bodySize: over })).toBe(413)
    expect(await send('/contacts', { bodySize: over })).toBe(413)
    expect(await send('/admin/login', { bodySize: over })).toBe(413)
  })

  it('fits one photo for a signed-in editor and no more', async () => {
    expect(await send('/api/media', { bodySize: MAX_EDITOR_BODY, signedIn: true })).toBe('passed')
    expect(await send('/api/media', { bodySize: MAX_EDITOR_BODY + 1, signedIn: true })).toBe(413)
  })

  it('must be known in advance', async () => {
    expect(await send('/api/users/login', { bodySize: 'unknown' })).toBe(411)
    expect(await send('/api/media', { bodySize: 'unknown', signedIn: true })).toBe(411)
  })
})

describe('frequency', () => {
  it.each(['login', 'forgot-password', 'reset-password'])(
    'of %s attempts is limited per visitor',
    async (action) => {
      allowAuthAttempt.mockResolvedValue(false)
      const path = `/api/users/${action}`

      expect(await send(path, { bodySize: 10, ip: '2001:db8:1:2::9' })).toBe(429)
      expect(allowAuthAttempt).toHaveBeenCalledWith('2001:db8:1:2::/64')
      // A session does not lift the limit.
      expect(await send(path, { bodySize: 10, signedIn: true })).toBe(429)
    },
  )

  it('of admin requests is limited, public pages and files are not counted', async () => {
    allowAdminRequest.mockResolvedValue(false)

    expect(await send('/admin')).toBe(429)
    expect(await send('/api/users/me')).toBe(429)
    expect(await send('/')).toBe('passed')
    expect(await send('/administration')).toBe('passed')
    expect(await send('/api/media/file/photo.jpg')).toBe('passed')
  })
})
