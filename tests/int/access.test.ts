import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import type { User } from '@/payload-types'

import { editor, png } from '../fixtures'

const file = { data: png, mimetype: 'image/png', name: 'pixel.png', size: png.length }

let payload: Payload
let user: User

beforeAll(async () => {
  payload = await getPayload({ config })
  user = await payload.create({ collection: 'users', data: editor })
})

afterAll(async () => {
  await payload.destroy()
})

describe('users', () => {
  it('are hidden from anonymous visitors', async () => {
    await expect(payload.find({ collection: 'users', overrideAccess: false })).rejects.toThrow(
      /not allowed/i,
    )
  })

  it('cannot be created, changed, unlocked or deleted by anonymous visitors', async () => {
    const asVisitor = { collection: 'users', overrideAccess: false } as const

    await expect(
      payload.create({ ...asVisitor, data: { email: 'intruder@example.com', password: 'x' } }),
    ).rejects.toThrow(/not allowed/i)
    await expect(
      payload.update({ ...asVisitor, id: user.id, data: { password: 'x' } }),
    ).rejects.toThrow(/not allowed/i)
    await expect(
      payload.unlock({ ...asVisitor, data: { email: editor.email, password: '' } }),
    ).rejects.toThrow(/not allowed/i)
    await expect(payload.delete({ ...asVisitor, id: user.id })).rejects.toThrow(/not allowed/i)
  })

  it('are managed by a signed-in editor', async () => {
    const asEditor = { collection: 'users', overrideAccess: false, user } as const
    const { id } = await payload.create({
      ...asEditor,
      data: { email: 'second@example.com', password: editor.password },
    })

    await payload.update({ ...asEditor, id, data: { email: 'renamed@example.com' } })
    await payload.unlock({ ...asEditor, data: { email: 'renamed@example.com', password: '' } })
    expect((await payload.find(asEditor)).docs.map(({ email }) => email).sort()).toEqual([
      editor.email,
      'renamed@example.com',
    ])

    await payload.delete({ ...asEditor, id })
    expect((await payload.count(asEditor)).totalDocs).toBe(1)
  })
})

describe('passwords', () => {
  const weak = 'thirteen-char'
  const message = /password/i

  it('must be long when an account is created or changed', async () => {
    await expect(
      payload.create({ collection: 'users', data: { email: 'weak@example.com', password: weak } }),
    ).rejects.toThrow(message)
    await expect(
      payload.update({ collection: 'users', id: user.id, data: { password: weak } }),
    ).rejects.toThrow(message)
  })

  it('must be long when reset by email', async () => {
    const token = await payload.forgotPassword({
      collection: 'users',
      data: { email: user.email },
      disableEmail: true,
    })
    const reset = (password: string) =>
      payload.resetPassword({
        collection: 'users',
        data: { token, password },
        overrideAccess: true,
      })

    await expect(reset(weak)).rejects.toThrow(message)
    await expect(reset('another-made-up-password')).resolves.toBeTruthy()
  })

  it('are never returned', async () => {
    const found = await payload.findByID({
      collection: 'users',
      id: user.id,
      showHiddenFields: true,
    })
    expect(found.password ?? null).toBeNull()
  })
})

describe('media', () => {
  it('is uploaded only by a signed-in editor and can be read by anyone', async () => {
    const upload = { collection: 'media', data: { alt: 'A pixel' }, file } as const

    await expect(payload.create({ ...upload, overrideAccess: false })).rejects.toThrow(
      /not allowed/i,
    )

    const image = await payload.create({ ...upload, overrideAccess: false, user })
    const found = await payload.findByID({
      collection: 'media',
      id: image.id,
      overrideAccess: false,
    })
    expect(found.alt).toBe('A pixel')
  })

  it('is changed and deleted by a signed-in editor', async () => {
    const image = await payload.create({ collection: 'media', data: { alt: 'Before' }, file })
    const asEditor = { collection: 'media', id: image.id, overrideAccess: false, user } as const

    expect((await payload.update({ ...asEditor, data: { alt: 'After' } })).alt).toBe('After')
    expect((await payload.delete(asEditor)).id).toBe(image.id)
  })

  it('accepts only images that can be shown in a browser', async () => {
    const page = Buffer.from('<script>alert(1)</script>')
    const disguised = { data: page, mimetype: 'image/png', name: 'photo.png', size: page.length }

    await expect(
      payload.create({ collection: 'media', data: { alt: 'Not an image' }, file: disguised }),
    ).rejects.toThrow()
  })

  it('cannot be changed or deleted by anonymous visitors', async () => {
    const image = await payload.create({ collection: 'media', data: { alt: 'Kept' }, file })
    const asVisitor = { collection: 'media', id: image.id, overrideAccess: false } as const

    await expect(payload.update({ ...asVisitor, data: { alt: 'Changed' } })).rejects.toThrow(
      /not allowed/i,
    )
    await expect(payload.delete(asVisitor)).rejects.toThrow(/not allowed/i)
  })
})
