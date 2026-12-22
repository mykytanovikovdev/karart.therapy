import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import type { User } from '@/payload-types'

import * as accounts from '../fixtures'
import { photoFromPhone } from '../photo-from-phone'

const { png } = accounts
const file = { data: png, mimetype: 'image/png', name: 'pixel.png', size: png.length }
const forbidden = { status: 403 }
const weakPassword = { data: { errors: [{ path: 'password' }] } }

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
  const unlock = { email: accounts.admin.email, password: '' }

  it('are closed for visitors', async () => {
    const { id } = admin

    await expect(payload.find(users)).rejects.toMatchObject(forbidden)
    await expect(payload.create({ ...users, data: intruder })).rejects.toMatchObject(forbidden)
    await expect(payload.update({ ...users, id, data: {} })).rejects.toMatchObject(forbidden)
    await expect(payload.unlock({ ...users, data: unlock })).rejects.toMatchObject(forbidden)
    await expect(payload.delete({ ...users, id })).rejects.toMatchObject(forbidden)
  })

  it('of other people are closed for an editor', async () => {
    const asEditor = { ...users, user: editor }
    const { id } = admin

    expect((await payload.find(asEditor)).docs.map((doc) => doc.id)).toEqual([editor.id])
    await expect(payload.create({ ...asEditor, data: intruder })).rejects.toMatchObject(forbidden)
    await expect(payload.update({ ...asEditor, id, data: {} })).rejects.toMatchObject(forbidden)
    await expect(payload.unlock({ ...asEditor, data: unlock })).rejects.toMatchObject(forbidden)
    await expect(payload.delete({ ...asEditor, id })).rejects.toMatchObject(forbidden)
  })

  it('let an editor change the own password, nothing else', async () => {
    const asEditor = { ...users, user: editor }
    const own = { email: editor.email, password: '' }
    await expect(payload.unlock({ ...asEditor, data: own })).rejects.toMatchObject(forbidden)
    await expect(payload.delete({ ...asEditor, id: editor.id })).rejects.toMatchObject(forbidden)

    const updated = await payload.update({
      ...asEditor,
      id: editor.id,
      data: { password: 'another-made-up-password', role: 'admin' },
    })
    expect(updated.role).toBe('editor')

    const login = { email: editor.email, password: 'another-made-up-password' }
    await expect(payload.login({ collection: 'users', data: login })).resolves.toBeTruthy()
  })

  it('are managed by an administrator', async () => {
    const asAdmin = { ...users, user: admin }
    const { id } = await payload.create({
      ...asAdmin,
      data: { ...accounts.editor, email: 'second@example.com' },
    })

    expect((await payload.update({ ...asAdmin, id, data: { role: 'admin' } })).role).toBe('admin')
    await payload.unlock({ ...asAdmin, data: { email: 'second@example.com', password: '' } })
    await payload.delete({ ...asAdmin, id })
    expect((await payload.count(asAdmin)).totalDocs).toBe(2)
  })
})

describe('passwords', () => {
  const password = 'thirteen-char'

  it('must be long when an account is created or changed', async () => {
    const data = { ...accounts.editor, email: 'weak@example.com', password }

    await expect(payload.create({ collection: 'users', data })).rejects.toMatchObject(weakPassword)
    await expect(
      payload.update({ collection: 'users', id: editor.id, data: { password } }),
    ).rejects.toMatchObject(weakPassword)
  })

  it('must be long when reset by email', async () => {
    const token = await payload.forgotPassword({
      collection: 'users',
      data: { email: editor.email },
      disableEmail: true,
    })
    const reset = (newPassword: string) =>
      payload.resetPassword({
        collection: 'users',
        data: { token, password: newPassword },
        overrideAccess: true,
      })

    await expect(reset(password)).rejects.toMatchObject(weakPassword)
    await expect(reset(accounts.editor.password)).resolves.toBeTruthy()
  })

  it('are never returned', async () => {
    const found = await payload.findByID({
      collection: 'users',
      id: editor.id,
      showHiddenFields: true,
    })
    expect(found.password ?? null).toBeNull()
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
