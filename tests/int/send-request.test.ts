import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { POST } from '@/app/(site)/booking/send/route'
import { confirmRequest } from '@/lib/requests/confirm'
import { notifyAbout } from '@/lib/requests/notifications'
import type { EventItem } from '@/payload-types'
import { MAX_REQUESTS_A_DAY, MAX_REQUESTS_A_DAY_FROM_ONE } from '@/security/limits'
import { isHuman } from '@/security/turnstile'

vi.mock('@/security/turnstile', () => ({ isHuman: vi.fn() }))
vi.mock('@/lib/requests/notifications', () => ({ notifyAbout: vi.fn() }))
vi.mock('@/lib/requests/confirm', () => ({ confirmRequest: vi.fn() }))

const answers = {
  name: 'Мария Выдуманная',
  contactMethod: 'email',
  contact: 'maria@example.com',
  preferredTime: 'По будням',
  message: 'Private',
  consent: 'on',
  token: 'token',
}

let payload: Payload
let visitors = 0

/** Every request comes from another address, unless a test is about the address. */
async function send(changes: Record<string, string> = {}, address = `203.0.113.${++visitors}`) {
  const body = new FormData()
  for (const [name, value] of Object.entries({ ...answers, ...changes })) body.set(name, value)
  const headers = { 'cf-connecting-ip': address }
  const response = await POST(
    new Request('http://localhost/booking/send', { method: 'POST', body, headers }),
  )
  return { status: response.status, ...(await response.json<{ outcome: string }>()) }
}

const hoursFromNow = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString()

const createEvent = async (changes: Partial<EventItem> = {}) => {
  const event = await payload.create({
    collection: 'events',
    data: {
      _status: 'published',
      title: 'Группа',
      startsAt: '2099-01-16T14:00:00.000Z',
      startsAt_tz: 'Asia/Tbilisi',
      endsAt: '2099-01-16T17:00:00.000Z',
      endsAt_tz: 'Asia/Tbilisi',
      price: 80,
      text: 'Выдуманная встреча.',
      ...changes,
    },
  })
  return String(event.id)
}

const saved = async () => (await payload.find({ collection: 'requests', limit: 0 })).docs

beforeAll(async () => {
  payload = await getPayload({ config })
})

beforeEach(async () => {
  vi.mocked(isHuman).mockResolvedValue(true)
  vi.mocked(notifyAbout).mockReset().mockResolvedValue()
  vi.mocked(confirmRequest).mockReset().mockResolvedValue()
  await payload.delete({ collection: 'requests', where: {} })
})

afterEach(() => {
  vi.restoreAllMocks()
})

afterAll(async () => {
  await payload.delete({ collection: 'requests', where: {} })
  await payload.delete({ collection: 'events', where: {} })
  await payload.destroy()
})

describe('a request from the form', () => {
  it('is saved as new', async () => {
    expect(await send({ status: 'processed', createdAt: '2020-01-01' })).toEqual({
      status: 200,
      outcome: 'sent',
    })
    const [request] = await saved()
    expect(request).toMatchObject({
      name: answers.name,
      contact: answers.contact,
      message: 'Private',
      purpose: 'Знакомство',
      status: 'new',
      consent: true,
    })
    expect(Date.now() - Date.parse(request?.createdAt ?? '')).toBeLessThan(60_000)
  })

  it('sent twice stays one, and the second does not change it', async () => {
    const id = crypto.randomUUID()
    const twice = await Promise.all([send({ id }), send({ id, name: 'Другое имя' })])
    expect(twice.map(({ outcome }) => outcome)).toEqual(['sent', 'sent'])
    expect(await send({ id, name: 'Третье имя' })).toMatchObject({ outcome: 'sent' })
    expect(await saved()).toHaveLength(1)
  })

  it('is announced after it is saved, and the visitor does not wait for that', async () => {
    vi.mocked(notifyAbout).mockReturnValue(new Promise(() => undefined))
    expect(await send()).toMatchObject({ outcome: 'sent' })
    const [request] = await saved()
    expect(notifyAbout).toHaveBeenCalledExactlyOnceWith(expect.anything(), request?.id)
  })

  it('is taken even when it cannot be announced', async () => {
    vi.spyOn(console, 'error').mockReturnValue()
    vi.mocked(notifyAbout).mockRejectedValue(new Error('No database'))
    expect(await send()).toMatchObject({ outcome: 'sent' })
  })

  it('sent again is not refused, although the form has closed since', async () => {
    const id = crypto.randomUUID()
    const event = await createEvent()
    await send({ id, event, age: '30' })
    await payload.delete({ collection: 'events', id: event })
    expect(await send({ id, event, age: '30' })).toMatchObject({ outcome: 'sent' })
    vi.spyOn(payload, 'count').mockResolvedValueOnce({ totalDocs: MAX_REQUESTS_A_DAY })
    expect(await send({ id })).toMatchObject({ outcome: 'sent' })
  })

  it('does not choose its own address', async () => {
    await send({ id: '1' })
    expect((await saved())[0]?.id).toMatch(/^[\da-f-]{36}$/)
  })

  it('is not saved with mistakes, from a minor or from a program', async () => {
    expect(await send({ contact: '' })).toMatchObject({ status: 400, outcome: 'mistakes' })
    expect(await send({ age: '17' })).toMatchObject({ status: 400, outcome: 'mistakes' })
    expect(isHuman).not.toHaveBeenCalled()
    // A program must not learn that it was noticed.
    expect(await send({ subject: 'Buy' })).toMatchObject({ status: 200, outcome: 'sent' })
    vi.mocked(isHuman).mockResolvedValue(false)
    expect(await send()).toMatchObject({ status: 403, outcome: 'notChecked' })
    expect(await saved()).toHaveLength(0)
    expect(notifyAbout).not.toHaveBeenCalled()
    expect(confirmRequest).not.toHaveBeenCalled()
  })

  it('is refused when it is not a form', async () => {
    const request = new Request('http://localhost/booking/send', { method: 'POST', body: '{}' })
    expect((await POST(request)).status).toBe(400)
  })

  it('waits when there are too many from one address', async () => {
    const address = '198.51.100.1'
    for (let attempt = 0; attempt < 3; attempt += 1) await send({ contact: '' }, address)
    expect(await send({}, address)).toMatchObject({ status: 429, outcome: 'tooOften' })
    expect(await send()).toMatchObject({ outcome: 'sent' })
  })

  it('is refused when one address has sent too many in a day, and others are not', async () => {
    const network = '2001:db8:7:7'
    await send({}, `${network}::1`)
    const [{ sender } = {}] = await saved()
    expect(sender).not.toContain(network)
    const data = {
      ...answers,
      contactMethod: 'email',
      status: 'new',
      purpose: '-',
      consent: true,
    } as const
    const add = (hoursAgo: number) =>
      payload.create({
        collection: 'requests',
        data: { ...data, sender, createdAt: hoursFromNow(-hoursAgo) },
      })
    await add(24.1)
    for (let count = 2; count < MAX_REQUESTS_A_DAY_FROM_ONE; count += 1) await add(23)

    expect(await send({}, `${network}::2`)).toMatchObject({ outcome: 'sent' })
    expect(await send({}, `${network}::3`)).toMatchObject({ status: 503, outcome: 'closed' })
    expect(await send()).toMatchObject({ outcome: 'sent' })
  })

  it('is refused when the whole site has got too many in a day', async () => {
    const count = vi.spyOn(payload, 'count')
    count.mockResolvedValueOnce({ totalDocs: MAX_REQUESTS_A_DAY })
    expect(await send()).toMatchObject({ status: 503, outcome: 'closed' })
    expect(notifyAbout).not.toHaveBeenCalled()
    count.mockResolvedValueOnce({ totalDocs: MAX_REQUESTS_A_DAY - 1 })
    expect(await send()).toMatchObject({ outcome: 'sent' })
  })

  it('does not get into the logs when the database fails', async () => {
    const lines: unknown[] = []
    for (const level of ['error', 'warn', 'log'] as const) {
      vi.spyOn(console, level).mockImplementation((...line) => lines.push(...line))
    }
    vi.spyOn(payload, 'create').mockRejectedValue(
      new Error(`Failed query\nparams: ${Object.values(answers).join()}`),
    )

    expect(await send()).toMatchObject({ status: 503, outcome: 'unavailable' })
    expect(lines).toContain('A request was not saved')
    for (const secret of [answers.name, answers.contact, answers.message]) {
      expect(JSON.stringify(lines.map(String))).not.toContain(secret)
    }
  })
})

describe('the letter to the visitor', () => {
  const addresses = () => vi.mocked(confirmRequest).mock.calls.map(([, , address]) => address)

  it('goes to the contact or to the address for it, and to nobody who gave none', async () => {
    const phone = { contactMethod: 'phone', contact: '+995 555 00 00 00' }
    await send({ contact: 'Maria@Example.com', confirmationEmail: 'other@example.com' })
    await send({ ...phone, confirmationEmail: 'Anna@Example.com' })
    await send(phone)
    expect(addresses()).toEqual(['maria@example.com', 'anna@example.com'])
  })

  it('is written once, although the button was pressed twice', async () => {
    const id = crypto.randomUUID()
    await Promise.all([send({ id }), send({ id })])
    await send({ id })
    expect(confirmRequest).toHaveBeenCalledOnce()
  })

  it('names the event', async () => {
    await send({ event: await createEvent(), age: '30' })
    expect(vi.mocked(confirmRequest).mock.calls[0]?.[3]).toMatchObject({ title: 'Группа' })
  })

  it('may fail without harm to the request, and the logs do not say to whom', async () => {
    const log = vi.spyOn(console, 'error').mockReturnValue()
    const error = Object.assign(new Error(answers.contact), { code: 'E_RECIPIENT_SUPPRESSED' })
    vi.mocked(confirmRequest).mockRejectedValue(error)
    expect(await send()).toMatchObject({ outcome: 'sent' })
    await vi.waitFor(() => {
      expect(log.mock.calls).toEqual([['A visitor got no letter', 'E_RECIPIENT_SUPPRESSED']])
    })
  })
})

describe('a request for an event', () => {
  it('keeps the name and the date from the database and nothing that the form does not ask', async () => {
    const event = await createEvent()
    expect(await send({ event, age: '30', gender: 'male' })).toMatchObject({ outcome: 'sent' })
    await payload.delete({ collection: 'events', id: event })
    expect(await saved()).toEqual([
      expect.objectContaining({
        purpose: 'Группа, 16 января, пятница, 18:00–21:00',
        preferredTime: null,
        message: null,
        age: 30,
        gender: null,
      }),
    ])
  })

  it('is not saved from a minor or without the age', async () => {
    const event = await createEvent()
    for (const age of ['17', '']) {
      expect(await send({ event, age })).toMatchObject({ status: 400, outcome: 'mistakes' })
    }
    expect(await saved()).toHaveLength(0)
  })

  it('is refused when the event has begun, is not published or does not exist', async () => {
    const begun = { startsAt: hoursFromNow(-0.1), endsAt: hoursFromNow(3) }
    for (const event of [
      await createEvent(begun),
      await createEvent({ _status: 'draft' }),
      '999999',
      'Группа',
    ]) {
      expect(await send({ event, age: '30' })).toMatchObject({
        status: 410,
        outcome: 'eventClosed',
      })
    }
    expect(await saved()).toHaveLength(0)
  })
})
