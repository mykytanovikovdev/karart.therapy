import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'

import { PHOTO_WIDTHS } from './src/lib/photo'
import { securityHeaders } from './src/security/headers'

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    loader: 'custom',
    loaderFile: './src/lib/photo-loader.ts',
    // Next.js joins both lists. The first photo widths are for pictures smaller than the screen.
    imageSizes: PHOTO_WIDTHS.slice(0, 1),
    deviceSizes: PHOTO_WIDTHS.slice(1),
  },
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

const payloadConfig = withPayload(nextConfig, { devBundleServerPackages: false })

/**
 * Payload asks browsers about the dark theme on every address, and Chrome loads the first page twice to answer.
 * Only the admin panel has that theme.
 */
async function headers() {
  const rules = (await payloadConfig.headers?.()) ?? []
  return rules.map((rule) =>
    rule.headers.some(({ key }) => key === 'Critical-CH')
      ? { ...rule, source: '/admin/:path*' }
      : rule,
  )
}

const config: NextConfig = { ...payloadConfig, headers }

export default config
