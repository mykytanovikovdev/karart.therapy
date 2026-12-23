import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'

import { securityHeaders } from './src/security/headers'

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Packages with a separate build for Cloudflare Workers:
  // https://opennext.js.org/cloudflare/howtos/workerd
  serverExternalPackages: ['jose'],
  // Every build worker opens the same local SQLite database, and starting several at once
  // fails with SQLITE_BUSY_RECOVERY. One worker is enough for a site of this size.
  // globalNotFound: the site and the admin panel have separate root layouts, so there is no common 404.
  experimental: { cpus: 1, globalNotFound: true },
  sassOptions: { loadPaths: ['src/styles'] },
  headers: () =>
    Promise.resolve([
      {
        source: '/:path*',
        headers: securityHeaders(process.env.NODE_ENV === 'development'),
      },
      {
        // Private pages and data must not stay in any cache.
        source: '/admin/:path*',
        headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
      },
      {
        // The *.workers.dev copy must never compete with the real domain in search results.
        source: '/:path*',
        has: [{ type: 'host', value: '.+\\.workers\\.dev' }],
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ]),
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
