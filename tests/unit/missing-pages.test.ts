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

interface Answer {
  status?: number
  cache?: 'HIT' | 'MISS'
}

let render = vi.fn<(answer: Answer) => Response>()
let visitor = ''
let visitors = 0

const ask = async (
  path: string,
  {
    from = visitor,
    isSignedIn = false,
    ...answer
  }: Answer & { from?: string; isSignedIn?: boolean } = {},
) =>
  limitMissingPages({
    request: new Request(`https://example.com${path}`, { headers: { 'cf-connecting-ip': from } }),
    limiter,
    isSignedIn: () => Promise.resolve(isSignedIn),
    open: () => Promise.resolve(render(answer)),
  })
const askTooOften = async () => {
  for (let index = 0; index <= LIMIT; index += 1) await ask(`/methods/invented-${index}`)
  render.mockClear()
}

beforeEach(() => {
  vi.useFakeTimers()
  render = vi.fn(({ status = 404, cache }) => {
    return new Response(null, { status, headers: cache && { 'x-nextjs-cache': cache } })
  })
  visitor = `203.0.113.${++visitors}`
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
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

it('does not count what is stored, even when Next.js answers 404 to a part of a page', async () => {
  for (let index = 0; index < LIMIT * 5; index += 1) {
    await ask('/methods/clay', { status: 200, cache: 'HIT' })
    await ask('/methods/clay', { status: 404, cache: 'HIT' })
    await ask('/api/media/file/clay.webp', { status: 200 })
  }
  expect(attempts.has(visitor)).toBe(false)
})

it.each([200, 304, 404])(
  'counts a missing page that is hidden behind the status %i',
  async (status) => {
    for (let index = 0; index <= LIMIT; index += 1)
      await ask('/events/9', { status, cache: 'MISS' })
    expect((await ask('/events/9')).status).toBe(429)
  },
)

it('never stops an editor: another site or a neighbour could lock the admin panel', async () => {
  await askTooOften()
  expect((await ask('/admin', { status: 200, isSignedIn: true })).status).toBe(200)
  expect((await ask('/admin', { status: 200 })).status).toBe(429)
})

it('opens pages when the limiter is broken', async () => {
  vi.spyOn(console, 'error').mockReturnValue()
  vi.spyOn(limiter, 'limit').mockRejectedValueOnce(new Error('Unavailable'))
  expect((await ask('/methods/invented')).status).toBe(404)
})

it('leaves the main pages and the form open to neighbours with the same address', async () => {
  await askTooOften()
  for (const path of [
    '/',
    '/methods',
    '/contacts',
    '/booking',
    '/booking/send',
    '/img/clay.webp',
  ]) {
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
