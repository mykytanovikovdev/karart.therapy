import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { isHuman } from '@/security/turnstile'

const verdict = { success: true, action: 'booking', hostname: 'example.com' }
const fetchVerdict = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchVerdict)
  vi.stubEnv('SERVER_URL', 'https://example.com')
  vi.stubEnv('TURNSTILE_SECRET_KEY', 'unit-tests-only')
  vi.spyOn(console, 'error').mockReturnValue()
  fetchVerdict.mockImplementation(() => Promise.resolve(Response.json(verdict)))
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  fetchVerdict.mockReset()
})

it('asks Cloudflare about the token and the address', async () => {
  expect(await isHuman('token', '203.0.113.7')).toBe(true)
  const body = fetchVerdict.mock.calls[0]?.[1]?.body
  expect(Object.fromEntries(body as URLSearchParams)).toEqual({
    secret: 'unit-tests-only',
    response: 'token',
    remoteip: '203.0.113.7',
  })
})

it.each([{ success: false }, { action: 'login' }, { hostname: 'evil.com' }, { action: undefined }])(
  'refuses a token with %o',
  async (difference) => {
    fetchVerdict.mockResolvedValue(Response.json({ ...verdict, ...difference }))
    expect(await isHuman('token', '')).toBe(false)
  },
)

it('does not ask about what cannot be a token', async () => {
  expect(await isHuman('', '')).toBe(false)
  expect(await isHuman('x'.repeat(2049), '')).toBe(false)
  vi.stubEnv('TURNSTILE_SECRET_KEY', '')
  expect(await isHuman('token', '')).toBe(false)
  expect(fetchVerdict).not.toHaveBeenCalled()
})

it('refuses everybody while Cloudflare does not answer', async () => {
  fetchVerdict.mockRejectedValue(new Error('No network'))
  expect(await isHuman('token', '')).toBe(false)
  fetchVerdict.mockResolvedValue(new Response('<html>', { status: 502 }))
  expect(await isHuman('token', '')).toBe(false)
})
