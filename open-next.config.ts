import { defineCloudflareConfig } from '@opennextjs/cloudflare/config'
import r2IncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache'
import d1NextTagCache from '@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache'

type Cache = typeof r2IncrementalCache

/** There is no end of addresses that do not exist, and every write to R2 is paid for. */
const cacheOfRealPages: Pick<Cache, 'name' | 'get' | 'set' | 'delete'> = {
  name: r2IncrementalCache.name,
  get: (...args) => r2IncrementalCache.get(...args),
  delete: (key) => r2IncrementalCache.delete(key),
  async set(key, value, type) {
    if ('meta' in value && value.meta?.status === 404) return
    await r2IncrementalCache.set(key, value, type)
  },
}

// No revalidation queue: OpenNext needs one only for time-based ISR.
export default defineCloudflareConfig({
  incrementalCache: cacheOfRealPages,
  tagCache: d1NextTagCache,
})
