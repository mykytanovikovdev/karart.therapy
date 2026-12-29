import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'

import { confirmRequest } from '@/lib/confirm-request'
import type { VisitorRequest } from '@/payload-types'
import { MAX_LETTERS_A_DAY } from '@/security/limits'

const address = 'maria@example.com'
const send = vi.fn()
const env = { EMAIL: { send }, LETTERS_FROM: 'hello@example.com' } as const
let payload: Payload

const createRequest = (changes: Partial<VisitorRequest>) =>
  payload.create({
    collection: 'requests',
    data: {
      status: 'new',
      name: 'Мария Выдуманная',
      purpose: 'Знакомство',
      contactMethod: 'email',
      contact: address,
      consent: true,
      ...changes,
    },
  })

beforeAll(async () => {
  payload = await getPayload({ config })
  await payload.updateGlobal({
    slug: 'site-settings',
    data: { name: 'Анна Примерова', tagline: 'Психолог' },
  })
})

beforeEach(async () => {
  send.mockReset().mockResolvedValue({ messageId: '1' })
  await payload.delete({ collection: 'requests', where: {} })
})

afterAll(async () => {
  await payload.delete({ collection: 'requests', where: {} })
  await payload.destroy()
})

it('writes from the address of the site to one person', async () => {
  await createRequest({})
  await confirmRequest(payload, env, address)
  expect(send).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      to: address,
      from: { email: 'hello@example.com', name: 'Анна Примерова' },
      subject: 'Заявка получена',
      headers: { 'Auto-Submitted': 'auto-generated' },
    }),
  )
  expect(JSON.stringify(send.mock.calls)).not.toContain('Мария')
})

it('does not flood an address, whichever field it was typed in', async () => {
  await createRequest({ createdAt: new Date(Date.now() - 25 * 3_600_000).toISOString() })
  await createRequest({ contact: 'other@example.com' })
  for (let count = 1; count <= MAX_LETTERS_A_DAY; count += 1) {
    await createRequest(
      count % 2 ? {} : { contactMethod: 'phone', contact: '+995', confirmationEmail: address },
    )
    await confirmRequest(payload, env, address)
  }
  expect(send).toHaveBeenCalledTimes(MAX_LETTERS_A_DAY)

  await createRequest({})
  await confirmRequest(payload, env, address)
  expect(send).toHaveBeenCalledTimes(MAX_LETTERS_A_DAY)
})
