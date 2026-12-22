import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { passedAccess } from '@/security/cloudflare-access'

import { createIssuer, type TokenOptions } from '../access-token'

const issuer = await createIssuer()
const stranger = await createIssuer()
const audience = 'our-application'
const fetchKeys = vi.fn<(url: string, init: RequestInit) => Promise<Response>>()

// Keys are cached per team, so every test gets a team of its own.
let team = 0
let teamDomain = ''

beforeEach(() => {
  team += 1
  teamDomain = `https://team-${team}.cloudflareaccess.com`
  fetchKeys.mockReset().mockImplementation(() => Promise.resolve(Response.json(issuer.certs)))
  vi.stubGlobal('fetch', fetchKeys)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const sign = (options: Partial<TokenOptions> = {}, by = issuer) =>
  by.sign({ issuer: teamDomain, audience, ...options })
const check = (token?: string, settings = { teamDomain, audience }) =>
  passedAccess(new Headers(token ? { 'cf-access-jwt-assertion': token } : {}), settings)

describe('passedAccess', () => {
  it('accepts a token that Access signed for this application', async () => {
    expect(await check(await sign())).toBe(true)
    expect(fetchKeys).toHaveBeenCalledWith(`${teamDomain}/cdn-cgi/access/certs`, {
      signal: expect.any(AbortSignal) as AbortSignal,
    })
  })

  it('rejects a missing or malformed token without asking for keys', async () => {
    const nothing = Buffer.from('null').toString('base64url')

    expect(await check()).toBe(false)
    expect(await check('a.b.c')).toBe(false)
    expect(await check(`${nothing}.${nothing}.${nothing}`)).toBe(false)
    expect(fetchKeys).not.toHaveBeenCalled()
  })

  it('rejects a token of another application, team or time', async () => {
    expect(await check(await sign({ audience: 'another-application' }))).toBe(false)
    expect(await check(await sign({ issuer: 'https://evil.cloudflareaccess.com' }))).toBe(false)
    expect(await check(await sign({ expiresIn: -1 }))).toBe(false)
    expect(await check(await sign({ alg: 'none' }))).toBe(false)
  })

  it('rejects a token signed by someone else', async () => {
    expect(await check(await sign({}, stranger))).toBe(false)
  })

  it('rejects changed contents', async () => {
    const [header, , signature] = (await sign()).split('.')
    const [, claims] = (await sign({ expiresIn: 9_999_999 })).split('.')
    expect(await check(`${header}.${claims}.${signature}`)).toBe(false)
  })

  it('lets nobody in while Access is not configured', async () => {
    expect(await check(await sign({ audience: '' }), { teamDomain, audience: '' })).toBe(false)
    expect(await check(await sign({ issuer: '' }), { teamDomain: '', audience })).toBe(false)
  })

  it('lets nobody in while the keys cannot be loaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    fetchKeys.mockResolvedValueOnce(new Response('', { status: 503 }))
    expect(await check(await sign())).toBe(false)
  })

  it('keeps keys for an hour and picks up new ones after a rotation', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const next = await createIssuer('key-2')

    await check(await sign())
    await check(await sign())
    expect(fetchKeys).toHaveBeenCalledTimes(1)

    fetchKeys.mockImplementation(() => Promise.resolve(Response.json(next.certs)))
    expect(await check(await sign({}, next))).toBe(false)
    expect(fetchKeys).toHaveBeenCalledTimes(1)

    vi.setSystemTime(Date.now() + 61_000)
    expect(await check(await sign({}, next))).toBe(true)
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
    expect(await check(await sign())).toBe(true)
  })
})
