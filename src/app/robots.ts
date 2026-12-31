import type { MetadataRoute } from 'next'

import { siteAddress } from '@/lib/search/site-address'

const robots = (): MetadataRoute.Robots => ({
  rules: { userAgent: '*', disallow: ['/admin', '/api/'] },
  sitemap: siteAddress('/sitemap.xml'),
})

export default robots
