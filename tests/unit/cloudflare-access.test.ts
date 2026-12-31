import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getAccessIdentity } from '@/security/cloudflare-access'

import { createIssuer, type TokenOptions } from '../access-token'

const issuer = await createIssuer()
const stranger = await createIssuer()
const audience = 'our-application'
const email = 'editor@example.com'
const fetchKeys = vi.fn<(url: string, init: RequestInit) => Promise<Response>>()

// Keys are cached per team, so every test gets a team of its own.
let team = 0
let teamDomain = ''

beforeEach(() => {
  team += 1
  teamDomain = `https://team-${team}.cloudflareaccess.com`
  fetchKeys.mockReset().mockImplementation(() => Promise.resolve(Response.json(issuer.certs)))
  vi.stubGlobal('fetch', fetchKeys)
  vi.stubEnv('ZERO_TRUST_TEAM_DOMAIN', teamDomain)
  vi.stubEnv('ZERO_TRUST_AUD', audience)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

const sign = (options: Partial<TokenOptions> = {}, by = issuer) =>
  by.sign({ issuer: teamDomain, audience, email, ...options })
const identify = (token?: string) =>
  getAccessIdentity(new Headers(token ? { 'cf-access-jwt-assertion': token } : {}))
const check = async (token?: string) => (await identify(token))?.email

describe('the identity from Cloudflare Access', () => {
  it('accepts a token that Access signed for this application', async () => {
    expect(await check(await sign())).toBe(email)
    expect(fetchKeys).toHaveBeenCalledWith(`${teamDomain}/cdn-cgi/access/certs`, {
      signal: expect.any(AbortSignal) as AbortSignal,
    })
  })

  it('tells when and where the person signed in', async () => {
    const signedInAt = new Date('2026-12-31T08:00:00.000Z')
    const token = await sign({ signedInAt, country: 'GE' })
    expect(await identify(token)).toEqual({ email, signedInAt, country: 'GE' })
  })

  it('rejects a missing or malformed token without asking for keys', async () => {
    const nothing = Buffer.from('null').toString('base64url')

    expect(await check()).toBeUndefined()
    expect(await check('a.b.c')).toBeUndefined()
    expect(await check(`${nothing}.${nothing}.${nothing}`)).toBeUndefined()
    expect(fetchKeys).not.toHaveBeenCalled()
  })

  it('rejects a token of another application, team or time', async () => {
    expect(await check(await sign({ audience: 'another-application' }))).toBeUndefined()
    expect(await check(await sign({ issuer: 'https://evil.cloudflareaccess.com' }))).toBeUndefined()
    expect(await check(await sign({ expiresIn: -1 }))).toBeUndefined()
    expect(await check(await sign({ alg: 'none' }))).toBeUndefined()
  })

  it('rejects a token signed by someone else', async () => {
    expect(await check(await sign({}, stranger))).toBeUndefined()
  })

  it('rejects changed contents', async () => {
    const [header, , signature] = (await sign()).split('.')
    const [, claims] = (await sign({ expiresIn: 9_999_999 })).split('.')
    expect(await check(`${header}.${claims}.${signature}`)).toBeUndefined()
  })

  it('lets nobody in while Access is not configured', async () => {
    vi.stubEnv('ZERO_TRUST_AUD', '')
    expect(await check(await sign({ audience: '' }))).toBeUndefined()
    vi.stubEnv('ZERO_TRUST_AUD', audience)
    vi.stubEnv('ZERO_TRUST_TEAM_DOMAIN', '')
    expect(await check(await sign({ issuer: '' }))).toBeUndefined()
  })

  it('needs an email, which a token for programs does not have', async () => {
    expect(await check(await sign({ email: undefined }))).toBeUndefined()
    expect(await check(await sign({ email: 'Editor@Example.com' }))).toBe(email)
  })

  it('lets nobody in while the keys cannot be loaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.useFakeTimers({ toFake: ['Date'] })
    fetchKeys.mockResolvedValueOnce(new Response('', { status: 503 }))
    const token = await sign()
    expect(await check(token)).toBeUndefined()

    // Asks again after a short pause, not for every request.
    expect(await check(token)).toBeUndefined()
    expect(fetchKeys).toHaveBeenCalledTimes(1)
    vi.setSystemTime(Date.now() + 6000)
    expect(await check(token)).toBe(email)
  })

  it('keeps keys for an hour and picks up new ones after a rotation', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const next = await createIssuer('key-2')

    await check(await sign())
    await check(await sign())
    expect(fetchKeys).toHaveBeenCalledTimes(1)

    fetchKeys.mockImplementation(() => Promise.resolve(Response.json(next.certs)))
    expect(await check(await sign({}, next))).toBeUndefined()
    expect(fetchKeys).toHaveBeenCalledTimes(1)

    vi.setSystemTime(Date.now() + 61_000)
    expect(await check(await sign({}, next))).toBe(email)
    expect(fetchKeys).toHaveBeenCalledTimes(2)

    vi.setSystemTime(Date.now() + 3_601_000)
    await check(await sign({}, next))
    expect(fetchKeys).toHaveBeenCalledTimes(3)
  })

  it('keeps known keys while Cloudflare cannot return new ones', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    await check(await sign())

    vi.setSystemTime(Date.now() + 3_601_000)
    fetchKeys.mockRejectedValue(new DOMException('The operation timed out', 'TimeoutError'))
    expect(await check(await sign())).toBe(email)
  })
})
