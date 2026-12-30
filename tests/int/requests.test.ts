import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { getCloudflare } from '@/lib/cloudflare'
import { deleteExpiredRequests } from '@/lib/delete-expired-requests'
import type { User, VisitorRequest } from '@/payload-types'

import * as accounts from '../fixtures'

const requests = { collection: 'requests', overrideAccess: false } as const
const forbidden = { status: 403 }
const data = {
  status: 'new' as const,
  name: 'Мария Выдуманная',
  purpose: 'Знакомство',
  contactMethod: 'telegram' as const,
  contact: '@example_name',
  preferredTime: 'По будням',
  message: 'Private',
  consent: true,
  createdAt: new Date().toISOString(),
}

let payload: Payload
let request: VisitorRequest

beforeAll(async () => {
  payload = await getPayload({ config })
})

beforeEach(async () => {
  await payload.delete({ collection: 'requests', where: {} })
  request = await payload.create({ collection: 'requests', data })
})

afterAll(async () => {
  await payload.destroy()
})

describe('requests of visitors', () => {
  it('are closed for visitors', async () => {
    const { id } = request

    await expect(payload.find(requests)).rejects.toMatchObject(forbidden)
    await expect(payload.count(requests)).rejects.toMatchObject(forbidden)
    await expect(payload.findByID({ ...requests, id })).rejects.toMatchObject(forbidden)
    await expect(payload.create({ ...requests, data })).rejects.toMatchObject(forbidden)
    await expect(payload.update({ ...requests, id, data: {} })).rejects.toMatchObject(forbidden)
    await expect(payload.delete({ ...requests, id })).rejects.toMatchObject(forbidden)
  })

  it.each([accounts.admin, accounts.editor])(
    'are read, marked and deleted, but not written or rewritten, by $role',
    async (account) => {
      const user = { ...account, id: 1, collection: 'users' } as User
      const signedIn = { ...requests, user }
      const { id } = request
      expect((await payload.findByID({ ...signedIn, id })).message).toBe('Private')
      await expect(payload.create({ ...signedIn, data })).rejects.toMatchObject(forbidden)

      const changed = await payload.update({
        ...signedIn,
        id,
        data: {
          status: 'processed',
          name: 'Other',
          purpose: 'Other',
          contactMethod: 'email',
          contact: 'other@example.com',
          preferredTime: 'Other',
          message: 'Other',
          age: 20,
          gender: 'other',
          consent: false,
          createdAt: '2020-01-01T00:00:00.000Z',
        },
      })
      expect(changed).toEqual({
        ...request,
        status: 'processed',
        sender: undefined,
        updatedAt: changed.updatedAt,
      })

      await payload.delete({ ...signedIn, id })
      expect((await payload.count(signedIn)).totalDocs).toBe(0)
    },
  )

  it.each<[Partial<VisitorRequest>, string]>([
    [{ consent: false }, 'consent'],
    [{ contact: '' }, 'contact'],
    [{ name: 'x'.repeat(101) }, 'name'],
    [{ contact: 'x'.repeat(201) }, 'contact'],
    [{ preferredTime: 'x'.repeat(201) }, 'preferredTime'],
    [{ message: 'x'.repeat(601) }, 'message'],
    [{ age: 17 }, 'age'],
    [{ age: 121 }, 'age'],
  ])('are not saved with %o', async (mistake, path) => {
    await expect(
      payload.create({ collection: 'requests', data: { ...data, ...mistake } }),
    ).rejects.toMatchObject({ status: 400, data: { errors: [{ path }] } })
  })

  it('never get the address of a deleted one', async () => {
    await payload.delete({ collection: 'requests', id: request.id })
    const next = await payload.create({ collection: 'requests', data })
    expect(next.id).not.toBe(request.id)
  })

  it('are listed with those that wait for an answer on top', async () => {
    const send = (name: string, status: 'new' | 'processed', createdAt: string) =>
      payload.create({ collection: 'requests', data: { ...data, name, status, createdAt } })
    await send('waits longest', 'new', '2026-01-01T00:00:00.000Z')
    await send('answered', 'processed', '2026-01-03T00:00:00.000Z')
    await send('answered before', 'processed', '2026-01-02T00:00:00.000Z')

    const { docs } = await payload.find({ collection: 'requests' })
    expect(docs.map(({ name }) => name)).toEqual([
      data.name,
      'waits longest',
      'answered',
      'answered before',
    ])
  })

  it('are deleted 90 days after they were sent, answered or not', async () => {
    const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString()
    for (const [name, days, status] of [
      ['kept', 89.9, 'processed'],
      ['old', 90.1, 'new'],
      ['older', 200, 'processed'],
    ] as const) {
      const sent = { ...data, name, status, createdAt: daysAgo(days) }
      await payload.create({ collection: 'requests', data: sent })
    }

    const { env } = await getCloudflare()
    await deleteExpiredRequests(env.D1)

    const { docs } = await payload.find({ collection: 'requests' })
    expect(docs.map(({ name }) => name).sort()).toEqual(['kept', data.name])
  })

  it('forget who has sent them after a day, and never show it', async () => {
    const add = (name: string, hours: number) => {
      const createdAt = new Date(Date.now() - hours * 3_600_000).toISOString()
      return payload.create({
        collection: 'requests',
        data: { ...data, name, sender: 'code', createdAt },
      })
    }
    await add('today', 23.9)
    await add('yesterday', 24.1)
    const { env } = await getCloudflare()
    await deleteExpiredRequests(env.D1)

    const { docs } = await payload.find({
      collection: 'requests',
      where: { sender: { exists: true } },
    })
    expect(docs.map(({ name }) => name)).toEqual(['today'])
    const user = { ...accounts.admin, id: 1, collection: 'users' } as User
    const shown = await payload.find({ ...requests, user })
    expect(shown.docs).toHaveLength(3)
    expect(JSON.stringify(shown.docs)).not.toContain('sender')
  })
})
