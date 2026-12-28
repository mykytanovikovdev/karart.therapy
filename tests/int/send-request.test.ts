import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { POST } from '@/app/(site)/booking/send/route'
import { notifyAbout } from '@/lib/notifications'
import { MAX_REQUESTS_A_DAY } from '@/security/limits'
import { isHuman } from '@/security/turnstile'

vi.mock('@/security/turnstile', () => ({ isHuman: vi.fn() }))
vi.mock('@/lib/notifications', () => ({ notifyAbout: vi.fn() }))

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

const saved = async () => (await payload.find({ collection: 'requests', limit: 0 })).docs

beforeAll(async () => {
  payload = await getPayload({ config })
})

beforeEach(async () => {
  vi.mocked(isHuman).mockResolvedValue(true)
  vi.mocked(notifyAbout).mockReset().mockResolvedValue()
  await payload.delete({ collection: 'requests', where: {} })
})

afterEach(() => {
  vi.restoreAllMocks()
})

afterAll(async () => {
  await payload.delete({ collection: 'requests', where: {} })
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
