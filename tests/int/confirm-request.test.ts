import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'

import { confirmRequest } from '@/lib/requests/confirm'
import type { VisitorRequest } from '@/payload-types'
import { MAX_LETTERS_A_DAY, MAX_LETTERS_A_DAY_TO_ONE } from '@/security/limits'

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
  for (let count = 1; count <= MAX_LETTERS_A_DAY_TO_ONE; count += 1) {
    await createRequest(
      count % 2 ? {} : { contactMethod: 'phone', contact: '+995', confirmationEmail: address },
    )
    await confirmRequest(payload, env, address)
  }
  expect(send).toHaveBeenCalledTimes(MAX_LETTERS_A_DAY_TO_ONE)

  await createRequest({})
  await confirmRequest(payload, env, address)
  expect(send).toHaveBeenCalledTimes(MAX_LETTERS_A_DAY_TO_ONE)
})

it('does not flood many addresses, and a request without one does not count', async () => {
  await createRequest({ contactMethod: 'phone', contact: '+995' })
  await Promise.all(
    Array.from({ length: MAX_LETTERS_A_DAY }, (_, index) =>
      createRequest({ contact: `maria+${index}@example.com` }),
    ),
  )
  await confirmRequest(payload, env, 'maria+0@example.com')
  expect(send).toHaveBeenCalledOnce()

  await createRequest({ contactMethod: 'phone', contact: '+995', confirmationEmail: address })
  await confirmRequest(payload, env, address)
  expect(send).toHaveBeenCalledOnce()
})

it('gives no links from a page that is not published', async () => {
  const contacts = { telegram: 'https://t.me/example', instagram: 'https://instagram.com/example' }
  const save = (_status: 'draft' | 'published') =>
    payload.updateGlobal({
      slug: 'contacts',
      data: {
        ...contacts,
        _status,
        title: 'Контакты',
        lead: 'Выдуманные.',
        office: {
          title: 'Кабинет',
          city: 'Примерск',
          street: 'ул. Выдуманная, 1',
          map: 'https://example.com',
        },
        hours: { opens: '10:00', closes: '19:00' },
        online: { title: 'Онлайн', text: 'Выдуманный текст.' },
      },
    })
  await save('published')
  await createRequest({})
  await confirmRequest(payload, env, address)
  await save('draft')
  await confirmRequest(payload, env, address)
  const letters = send.mock.calls.map(([letter]) => JSON.stringify(letter))
  expect(letters.map((letter) => letter.includes(contacts.telegram))).toEqual([true, false])
})
