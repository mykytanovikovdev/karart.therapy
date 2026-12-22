import { describe, expect, it } from 'vitest'

import { hasSession } from '@/security/session'

import { makeToken, payloadSecret } from '../session-token'

const check = (headers: HeadersInit) => hasSession(new Headers(headers), payloadSecret)

describe('hasSession', () => {
  it('accepts a valid token from the cookie or the header', async () => {
    const token = makeToken()

    expect(await check({ cookie: `theme=light; payload-token=${token}` })).toBe(true)
    expect(await check({ authorization: `JWT ${token}` })).toBe(true)
    expect(await check({ authorization: `Bearer ${token}` })).toBe(true)
  })

  it('rejects a missing, malformed or renamed token', async () => {
    expect(await check({})).toBe(false)
    expect(await check({ cookie: 'payload-token=1' })).toBe(false)
    expect(await check({ cookie: 'payload-token=a.b.c' })).toBe(false)
    expect(await check({ cookie: `not-payload-token=${makeToken()}` })).toBe(false)
  })

  it('rejects an expired token', async () => {
    expect(await check({ authorization: `JWT ${makeToken({ expiresIn: -1 })}` })).toBe(false)
  })

  it('rejects a token signed with another secret', async () => {
    const token = makeToken({ secret: 'someone-else' })
    expect(await check({ authorization: `JWT ${token}` })).toBe(false)
  })

  it('rejects changed contents and removed signatures', async () => {
    const [header, , signature] = makeToken().split('.')
    const forged = Buffer.from(JSON.stringify({ id: 2, exp: 9_999_999_999 })).toString('base64url')

    expect(await check({ authorization: `JWT ${header}.${forged}.${signature}` })).toBe(false)
    expect(await check({ authorization: `JWT ${header}.${forged}.` })).toBe(false)

    const unsigned = Buffer.from(JSON.stringify({ alg: 'none' })).toString('base64url')
    expect(await check({ authorization: `JWT ${unsigned}.${forged}.` })).toBe(false)
  })

  it('never passes when the secret is not configured', async () => {
    const headers = new Headers({ authorization: `JWT ${makeToken({ secret: '' })}` })
    expect(await hasSession(headers, '')).toBe(false)
  })
})
