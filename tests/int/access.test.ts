import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { getCloudflare } from '@/lib/cloudflare'
import { sendMessage } from '@/lib/telegram'
import type { User } from '@/payload-types'
import { hasAccount } from '@/security/accounts'

import { createIssuer, type TokenOptions } from '../access-token'
import * as accounts from '../fixtures'
import { photoFromPhone } from '../photo-from-phone'

vi.mock('@/lib/telegram', () => ({ hasBot: () => true, sendMessage: vi.fn() }))

const { png } = accounts
const file = { data: png, mimetype: 'image/png', name: 'pixel.png', size: png.length }
const forbidden = { status: 403 }

let payload: Payload
let admin: User
let editor: User

beforeAll(async () => {
  payload = await getPayload({ config })
  admin = await payload.create({ collection: 'users', data: accounts.admin })
  editor = await payload.create({ collection: 'users', data: accounts.editor })
})

afterAll(async () => {
  await payload.destroy()
})

describe('accounts', () => {
  const users = { collection: 'users', overrideAccess: false } as const
  const intruder = { ...accounts.admin, email: 'intruder@example.com' }

  it('are closed for visitors', async () => {
    const { id } = admin

    await expect(payload.find(users)).rejects.toMatchObject(forbidden)
    await expect(payload.create({ ...users, data: intruder })).rejects.toMatchObject(forbidden)
    await expect(payload.update({ ...users, id, data: {} })).rejects.toMatchObject(forbidden)
    await expect(payload.delete({ ...users, id })).rejects.toMatchObject(forbidden)
  })

  it('show an editor only the own one and cannot be changed', async () => {
    const asEditor = { ...users, user: editor }

    expect((await payload.find(asEditor)).docs.map((doc) => doc.id)).toEqual([editor.id])
    await expect(payload.create({ ...asEditor, data: intruder })).rejects.toMatchObject(forbidden)
    for (const { id } of [admin, editor]) {
      const change = { ...asEditor, id, data: { role: 'admin' } } as const
      await expect(payload.update(change)).rejects.toMatchObject(forbidden)
      await expect(payload.delete({ ...asEditor, id })).rejects.toMatchObject(forbidden)
    }
  })

  it('are managed by an administrator', async () => {
    const asAdmin = { ...users, user: admin }
    const { id, email } = await payload.create({
      ...asAdmin,
      data: { ...accounts.editor, email: ' Second@Example.com' },
    })
    expect(email).toBe('second@example.com')

    await expect(
      payload.create({ ...asAdmin, data: { ...accounts.editor, email: 'SECOND@example.com' } }),
    ).rejects.toMatchObject({ status: 400, data: { errors: [{ path: 'email' }] } })

    expect((await payload.update({ ...asAdmin, id, data: { role: 'admin' } })).role).toBe('admin')
    await payload.delete({ ...asAdmin, id })
    expect((await payload.count(asAdmin)).totalDocs).toBe(2)
  })
})

describe('sign-in', () => {
  const team = { issuer: 'https://team.cloudflareaccess.com', audience: 'our-application' }
  const messages = vi.mocked(sendMessage)
  let issuer: Awaited<ReturnType<typeof createIssuer>>

  beforeAll(async () => {
    issuer = await createIssuer()
  })

  beforeEach(() => {
    messages.mockReset().mockResolvedValue(true)
    vi.stubGlobal('fetch', () => Promise.resolve(Response.json(issuer.certs)))
    vi.stubEnv('ZERO_TRUST_TEAM_DOMAIN', team.issuer)
    vi.stubEnv('ZERO_TRUST_AUD', team.audience)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  const present = async (options: Partial<TokenOptions>, userAgent = '') =>
    new Headers({
      'cf-access-jwt-assertion': await issuer.sign({ ...team, ...options }),
      'user-agent': userAgent,
    })

  it('finds the account of the person whom Cloudflare Access let in', async () => {
    const signIn = async (email: string, audience = team.audience) =>
      (await payload.auth({ headers: await present({ email, audience }) })).user

    expect(await signIn('Editor@Example.com')).toMatchObject({ id: editor.id, role: 'editor' })
    expect(await signIn('stranger@example.com')).toBeNull()
    expect(await signIn(editor.email, 'another-application')).toBeNull()
    expect((await payload.auth({ headers: new Headers() })).user).toBeNull()
  })

  it('is reported once, however many requests come with it', async () => {
    const email = 'newcomer@example.com'
    const { id } = await payload.create({
      collection: 'users',
      data: { ...accounts.editor, email },
    })
    const reports = () =>
      messages.mock.calls.map(([{ text }]) => text).filter((text) => text.includes(email))
    const at = (time: string) => new Date(`2026-01-01T${time}.000Z`)
    const iPhone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 20_1 like Mac OS X)'
    const open = async (options: Partial<TokenOptions>, userAgent?: string) => {
      const headers = await present({ email, ...options }, userAgent)
      await Promise.all([1, 2, 3].map(() => payload.auth({ headers })))
    }

    await open({ signedInAt: at('10:00:00'), country: 'GE' }, iPhone)
    await vi.waitFor(() => {
      expect(reports()).toHaveLength(1)
    })
    expect(reports()[0]).toMatch(
      /^Вход в админку сайта: newcomer@example\.com\nУстройство: iPhone\nСтрана: Грузия\n/,
    )

    // Somebody signed in earlier and comes to the admin panel only now. Tor has a code of its own, which is not a country.
    await open({ signedInAt: at('09:00:00'), country: 'T1' })
    await vi.waitFor(() => {
      expect(reports()).toHaveLength(2)
    })
    expect(reports()[1]).toContain(
      'Устройство: не удалось определить\nСтрана: не удалось определить',
    )

    // Both devices go on.
    await open({ signedInAt: at('10:00:00') }, iPhone)
    await open({ signedInAt: at('09:00:00') })
    const { lastSignIn } = await payload.delete({ collection: 'users', id })
    expect(lastSignIn).toBe(at('10:00:00').toISOString())
    expect(reports()).toHaveLength(2)
  })

  it('of a person without an account is not an account', async () => {
    const { D1 } = (await getCloudflare()).env
    expect(await hasAccount(D1, await present({ email: 'Editor@Example.com' }))).toBe(true)
    expect(await hasAccount(D1, await present({ email: 'stranger@example.com' }))).toBe(false)
    expect(await hasAccount(D1, new Headers())).toBe(false)
  })

  it('cannot be hidden: nobody changes its time by hand', async () => {
    const change = { data: { lastSignIn: '2030-01-01T00:00:00.000Z' }, overrideAccess: false }
    const { lastSignIn } = await payload.update({
      collection: 'users',
      id: admin.id,
      user: admin,
      ...change,
    })
    expect(lastSignIn).not.toBe(change.data.lastSignIn)
  })

  it('is not needed for development, but only on the same computer', async () => {
    const signIn = async (headers: Record<string, string>) =>
      (await payload.auth({ headers: new Headers(headers) })).user
    const host = 'localhost:3000'

    vi.stubEnv('NODE_ENV', 'development')
    expect(await signIn({ host, origin: `http://${host}` })).toMatchObject({ role: 'admin' })
    expect(await signIn({ host: '192.168.1.2:3000' })).toBeNull()
    expect(await signIn({ host, origin: 'https://evil.com' })).toBeNull()

    vi.stubEnv('REMOTE_BINDINGS', 'true')
    expect(await signIn({ host })).toBeNull()
    vi.stubEnv('REMOTE_BINDINGS', '')
    vi.stubEnv('NODE_ENV', 'production')
    expect(await signIn({ host })).toBeNull()
  })

  it('with a password does not exist', async () => {
    const data = { email: admin.email, password: '' }
    await expect(payload.login({ collection: 'users', data })).rejects.toMatchObject(forbidden)
  })
})

describe('photos', () => {
  const media = { collection: 'media', overrideAccess: false } as const

  it('can be seen by anyone and changed only by an editor', async () => {
    const asEditor = { ...media, user: editor }
    const { id } = await payload.create({ ...asEditor, data: { alt: 'Before' }, file })

    expect((await payload.findByID({ ...media, id })).alt).toBe('Before')
    await expect(payload.create({ ...media, data: { alt: '' }, file })).rejects.toMatchObject(
      forbidden,
    )
    await expect(payload.update({ ...media, id, data: {} })).rejects.toMatchObject(forbidden)
    await expect(payload.delete({ ...media, id })).rejects.toMatchObject(forbidden)

    expect((await payload.update({ ...asEditor, id, data: { alt: 'After' } })).alt).toBe('After')
    expect((await payload.delete({ ...asEditor, id })).id).toBe(id)
  })

  it('are accepted only in formats that lose their metadata', async () => {
    const upload = (data: Buffer, mimetype: string) =>
      payload.create({
        collection: 'media',
        data: { alt: 'A photo' },
        file: { data, mimetype, name: 'photo', size: data.length },
      })
    const phone = photoFromPhone({ secret: 'GPS', orientation: 6 })

    expect((await upload(phone, 'image/jpeg')).filesize).toBeLessThan(phone.length)
    await expect(upload(phone.subarray(0, -2), 'image/jpeg')).rejects.toMatchObject({ status: 400 })
    await expect(upload(Buffer.from('<script>'), 'image/png')).rejects.toMatchObject({
      status: 400,
    })
    await expect(upload(Buffer.from('GIF89a'), 'image/gif')).rejects.toMatchObject({ status: 400 })
  })
})
