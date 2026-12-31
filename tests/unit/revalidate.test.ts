import type { Config } from 'payload'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { revalidateOnPublish } from '@/lib/revalidate'

const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }))
vi.mock('next/cache', () => ({ revalidatePath }))

const collection = (slug: string) => ({ slug, fields: [] })
const config = {
  collections: ['services', 'requests', 'users'].map(collection),
  globals: [collection('home')],
} as unknown as Config

async function hooksOf(slug: string) {
  const { collections = [], globals = [] } = await revalidateOnPublish(config)
  const { hooks } = [...collections, ...globals].find((entity) => entity.slug === slug) ?? {}
  return hooks as
    { afterChange?: ((args: object) => void)[]; afterDelete?: (() => void)[] } | undefined
}

beforeEach(() => {
  vi.stubEnv('NEXT_RUNTIME', 'nodejs')
})

afterEach(() => {
  vi.unstubAllEnvs()
  revalidatePath.mockClear()
})

describe.each(['services', 'home'])('a change of "%s"', (slug) => {
  it.each([
    ['published', {}, 'published', 1],
    ['published together with others', { draft: 'true' }, 'published', 1],
    ['taken off the site', {}, 'draft', 1],
    ['saved as a draft', { draft: 'true' }, 'draft', 0],
  ])('%s', async (_name, query, _status, times) => {
    const hooks = await hooksOf(slug)
    for (const hook of hooks?.afterChange ?? []) hook({ doc: { _status }, req: { query } })
    expect(revalidatePath.mock.calls).toEqual(Array(times).fill(['/', 'layout']))
  })
})

it('renews the site when an entry is deleted', async () => {
  for (const hook of (await hooksOf('services'))?.afterDelete ?? []) hook()
  expect(revalidatePath).toHaveBeenCalledOnce()
})

it.each(['requests', 'users'])('leaves "%s" alone: they are not on the site', async (slug) => {
  expect(await hooksOf(slug)).toBeUndefined()
})

it('does nothing outside Next.js', async () => {
  vi.stubEnv('NEXT_RUNTIME', undefined)
  expect(await revalidateOnPublish(config)).toBe(config)
})
