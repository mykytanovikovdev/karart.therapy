import { defineCloudflareConfig } from '@opennextjs/cloudflare/config'
import d1NextTagCache from '@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache'

import { pageCache } from './src/lib/page-cache'

// No revalidation queue: OpenNext needs one only for time-based ISR.
export default defineCloudflareConfig({
  incrementalCache: pageCache,
  tagCache: d1NextTagCache,
})
