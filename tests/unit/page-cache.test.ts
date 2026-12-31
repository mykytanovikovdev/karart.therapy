import { beforeEach, expect, it, vi } from 'vitest'

import { pageCache } from '@/lib/page-cache'

const { stored, request } = vi.hoisted(() => ({
  stored: new Map<string, { value: object; lastModified: number }>(),
  request: { ctx: {} },
}))

vi.mock('@opennextjs/cloudflare', () => ({ getCloudflareContext: () => request }))
vi.mock('@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache', () => ({
  default: {
    name: 'r2',
    get: (key: string) => Promise.resolve(stored.get(key) ?? null),
    set: (key: string, value: object) => {
      stored.set(key, { value, lastModified: Date.now() })
      return Promise.resolve()
    },
    delete: (key: string) => {
      stored.delete(key)
      return Promise.resolve()
    },
  },
}))

const page = { type: 'app', html: '<p>Text</p>', rsc: '' } as const

beforeEach(() => {
  stored.clear()
  request.ctx = {}
  vi.useFakeTimers({ now: 1000 })
  return () => vi.useRealTimers()
})

it('a page is as old as the start of its rendering', async () => {
  expect(await pageCache.get('/events', 'cache')).toBeNull()
  vi.setSystemTime(1400)
  await pageCache.set('/events', page, 'cache')

  request.ctx = {}
  vi.setSystemTime(2000)
  expect(await pageCache.get('/events', 'cache')).toEqual({ value: page, lastModified: 1000 })
})

it('a page from a build is as old as its file', async () => {
  stored.set('/about', { value: page, lastModified: 500 })
  expect(await pageCache.get('/about', 'cache')).toEqual({ value: page, lastModified: 500 })
})

it('a page that does not exist is not stored, and neither is what it was before', async () => {
  const missing = { ...page, meta: { status: 404 } }
  await pageCache.set('/methods/unknown', missing, 'cache')
  await pageCache.set('/events/1', page, 'cache')
  await pageCache.set('/events/1', missing, 'cache')
  expect(stored.size).toBe(0)
})
