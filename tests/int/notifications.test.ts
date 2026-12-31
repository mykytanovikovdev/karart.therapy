import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { getCloudflare } from '@/lib/cloudflare'
import { notifyAbout, notifyAboutRest, remindAboutWaiting } from '@/lib/requests/notifications'
import { sendMessage } from '@/lib/telegram'
import type { VisitorRequest } from '@/payload-types'
import { MAX_NOTIFICATIONS_AN_HOUR } from '@/security/limits'

vi.mock('@/lib/telegram', () => ({ hasBot: () => true, sendMessage: vi.fn() }))

const LIST = 'http://localhost:3000/admin/collections/requests'
const send = vi.mocked(sendMessage)
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString()

let payload: Payload
let db: D1Database

const create = (changes: Partial<VisitorRequest> = {}) =>
  payload.create({
    collection: 'requests',
    data: {
      status: 'new',
      name: 'Мария Выдуманная',
      purpose: 'Группа, 16 января',
      contactMethod: 'whatsapp',
      contact: '+995 555 00 00 00',
      preferredTime: 'По будням',
      message: 'Private',
      age: 30,
      gender: 'female',
      consent: true,
      ...changes,
    },
  })

const texts = () => send.mock.calls.map(([{ text }]) => text)

beforeAll(async () => {
  payload = await getPayload({ config })
  db = (await getCloudflare()).env.D1
})

beforeEach(async () => {
  send.mockReset().mockResolvedValue(true)
  await payload.delete({ collection: 'requests', where: {} })
})

afterAll(async () => {
  await payload.delete({ collection: 'requests', where: {} })
  await payload.destroy()
})

describe('a message about a new request', () => {
  it('names the person and the way to answer, and nothing else', async () => {
    const { id } = await create()
    await notifyAbout(db, id)
    expect(send.mock.calls).toEqual([
      [
        {
          text: 'Новая заявка\nИмя: Мария Выдуманная\nГде удобнее общаться: WhatsApp',
          quote: 'Мария Выдуманная',
          button: { text: 'Открыть заявку', url: `${LIST}/${id}` },
        },
      ],
    ])
  })

  it('goes out once, however many try to send it', async () => {
    const { id } = await create()
    await Promise.all([notifyAbout(db, id), notifyAboutRest(db), notifyAbout(db, id)])
    await notifyAboutRest(db)
    expect(send).toHaveBeenCalledTimes(1)
  })

  it('is repeated when Telegram did not take it', async () => {
    const { id } = await create()
    send.mockResolvedValueOnce(false)
    await notifyAbout(db, id)
    send.mockResolvedValueOnce(false)
    await notifyAboutRest(db)
    await notifyAboutRest(db)
    await notifyAboutRest(db)
    expect(send).toHaveBeenCalledTimes(3)
  })

  it('becomes a summary above the limit of an hour', async () => {
    for (let index = 1; index < MAX_NOTIFICATIONS_AN_HOUR; index += 1) {
      await create({ notifiedAt: hoursAgo(0.9) })
    }
    await create({ notifiedAt: hoursAgo(1.1) })
    for (let index = 0; index < 3; index += 1) await notifyAbout(db, (await create()).id)
    expect(send).toHaveBeenCalledTimes(1)

    await notifyAboutRest(db)
    expect(send.mock.lastCall).toEqual([
      { text: 'Новых заявок: 2', button: { text: 'Открыть заявки', url: LIST } },
    ])
  })

  it('does not come when the request is already answered', async () => {
    await create({ status: 'processed' })
    await notifyAboutRest(db)
    expect(send).not.toHaveBeenCalled()
  })
})

describe('a reminder', () => {
  it('comes once, a day after the message, while there is no answer', async () => {
    await create({ name: 'Ждёт', notifiedAt: hoursAgo(24.1) })
    await create({ name: 'Недавно', notifiedAt: hoursAgo(23.9) })
    await create({ name: 'Отвечено', notifiedAt: hoursAgo(30), status: 'processed' })
    await Promise.all([remindAboutWaiting(db), remindAboutWaiting(db)])
    await remindAboutWaiting(db)
    expect(texts()).toEqual([
      'Заявка ждёт ответа больше суток\nИмя: Ждёт\nГде удобнее общаться: WhatsApp',
    ])
  })

  it('is repeated when Telegram did not take it, and is one for all requests', async () => {
    for (const name of ['Первая', 'Вторая']) await create({ name, notifiedAt: hoursAgo(25) })
    send.mockResolvedValueOnce(false)
    for (let run = 0; run < 3; run += 1) await remindAboutWaiting(db)
    expect(texts()).toEqual(Array(2).fill('Заявок ждут ответа больше суток: 2'))
  })
})
