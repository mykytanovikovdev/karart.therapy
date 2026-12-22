import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Packages with a separate build for Cloudflare Workers:
  // https://opennext.js.org/cloudflare/howtos/workerd
  serverExternalPackages: ['jose'],
  // Every build worker opens the same local SQLite database, and starting several at once
  // fails with SQLITE_BUSY_RECOVERY. One worker is enough for a site of this size.
  experimental: { cpus: 1 },
  headers: () =>
    Promise.resolve([
      {
        // The *.workers.dev copy must never compete with the real domain in search results.
        source: '/:path*',
        has: [{ type: 'host', value: '.+\\.workers\\.dev' }],
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ]),
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
