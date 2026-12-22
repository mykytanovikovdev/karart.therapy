import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import type { User } from '@/payload-types'

// A 1x1 transparent PNG
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)
const file = { data: png, mimetype: 'image/png', name: 'pixel.png', size: png.length }

let payload: Payload
let user: User

beforeAll(async () => {
  payload = await getPayload({ config })
  user = await payload.create({
    collection: 'users',
    data: { email: 'editor@example.com', password: 'made-up-password' },
  })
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

  it('cannot be created, changed or deleted by anonymous visitors', async () => {
    const asVisitor = { collection: 'users', overrideAccess: false } as const

    await expect(
      payload.create({ ...asVisitor, data: { email: 'intruder@example.com', password: 'x' } }),
    ).rejects.toThrow(/not allowed/i)
    await expect(
      payload.update({ ...asVisitor, id: user.id, data: { password: 'x' } }),
    ).rejects.toThrow(/not allowed/i)
    await expect(payload.delete({ ...asVisitor, id: user.id })).rejects.toThrow(/not allowed/i)
  })

  it('are visible to a signed-in editor', async () => {
    const { docs } = await payload.find({ collection: 'users', overrideAccess: false, user })
    expect(docs.map((doc) => doc.email)).toEqual(['editor@example.com'])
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

  it('cannot be changed or deleted by anonymous visitors', async () => {
    const image = await payload.create({ collection: 'media', data: { alt: 'Kept' }, file })
    const asVisitor = { collection: 'media', id: image.id, overrideAccess: false } as const

    await expect(payload.update({ ...asVisitor, data: { alt: 'Changed' } })).rejects.toThrow(
      /not allowed/i,
    )
    await expect(payload.delete(asVisitor)).rejects.toThrow(/not allowed/i)
  })
})
