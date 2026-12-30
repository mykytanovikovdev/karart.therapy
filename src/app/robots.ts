import type { MetadataRoute } from 'next'

import { siteAddress } from '@/lib/site-address'

const robots = (): MetadataRoute.Robots => ({
  rules: { userAgent: '*', disallow: ['/admin', '/api/'] },
  sitemap: siteAddress('/sitemap.xml'),
})

export default robots
