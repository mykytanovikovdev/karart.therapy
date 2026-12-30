import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { limitMissingPages } from '@/security/missing-pages'

const LIMIT = 3
const attempts = new Map<string, number>()
const limiter: RateLimit = {
  limit: ({ key }: { key: string }) => {
    attempts.set(key, (attempts.get(key) ?? 0) + 1)
    return Promise.resolve({ success: (attempts.get(key) ?? 0) <= LIMIT })
  },
}

let render = vi.fn<(status: number) => Response>()
let visitor = ''
let visitors = 0

const ask = async (path: string, { status = 404, from = visitor } = {}) => {
  const request = new Request(`https://example.com${path}`, {
    headers: { 'cf-connecting-ip': from },
  })
  return limitMissingPages(request, limiter, () => Promise.resolve(render(status)))
}
const askTooOften = async () => {
  for (let index = 0; index <= LIMIT; index += 1) await ask(`/methods/invented-${index}`)
  render.mockClear()
}

beforeEach(() => {
  vi.useFakeTimers()
  render = vi.fn((status) => new Response(null, { status }))
  visitor = `203.0.113.${++visitors}`
})

afterEach(() => {
  vi.useRealTimers()
})

it('stops rendering for somebody who keeps inventing addresses, for a minute', async () => {
  await askTooOften()
  const refusal = await ask('/methods/one-more')
  expect(refusal.status).toBe(429)
  expect(refusal.headers.get('retry-after')).toBe('60')
  expect(render).not.toHaveBeenCalled()

  vi.advanceTimersByTime(60_000)
  expect((await ask('/methods/one-more')).status).toBe(404)
})

it('does not count pages that exist', async () => {
  for (let index = 0; index < LIMIT * 5; index += 1) await ask('/methods/clay', { status: 200 })
  expect(attempts.has(visitor)).toBe(false)
})

it('leaves the main pages and the form open to neighbours with the same address', async () => {
  await askTooOften()
  for (const path of ['/', '/methods', '/contacts', '/booking', '/booking/send']) {
    expect((await ask(path, { status: 200 })).status).toBe(200)
  }
})

it('leaves everybody else alone', async () => {
  await askTooOften()
  expect((await ask('/methods/clay', { status: 200, from: '198.51.100.7' })).status).toBe(200)
})

it('takes an IPv6 network for one visitor', async () => {
  for (let index = 0; index <= LIMIT; index += 1) {
    await ask(`/events/${index}`, { from: `2001:db8:1:1::${index + 1}` })
  }
  expect((await ask('/events/9', { from: '2001:db8:1:1::ffff' })).status).toBe(429)
  expect((await ask('/events/9', { from: '2001:db8:1:2::1' })).status).toBe(404)
})
