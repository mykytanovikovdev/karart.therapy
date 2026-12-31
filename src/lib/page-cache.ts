import { getCloudflareContext } from '@opennextjs/cloudflare'
import r2Cache from '@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache'

type Cache = Pick<typeof r2Cache, 'name' | 'get' | 'set' | 'delete'>

/** When each request began to look for its page, by the context of the request. */
const startedAt = new WeakMap<object, number>()

/** Rendered pages in R2, with two corrections: docs/page-cache.md. */
export const pageCache: Cache = {
  name: r2Cache.name,
  delete: (key) => r2Cache.delete(key),

  async get(key, type) {
    const { ctx } = getCloudflareContext()
    if (!startedAt.has(ctx)) startedAt.set(ctx, Date.now())

    const entry = await r2Cache.get(key, type)
    if (!entry?.value) return entry
    const { renderedAt, ...value } = entry.value as typeof entry.value & { renderedAt?: number }
    return { value: value as typeof entry.value, lastModified: renderedAt ?? entry.lastModified }
  },

  async set(key, value, type) {
    // Also a page that was taken off the site: what is left of it must not come back.
    if ('meta' in value && value.meta?.status === 404) return r2Cache.delete(key)
    const renderedAt = startedAt.get(getCloudflareContext().ctx) ?? Date.now()
    await r2Cache.set(key, { ...value, renderedAt } as typeof value, type)
  },
}
