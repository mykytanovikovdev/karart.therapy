/** Address of the page that each global describes. */
export const pagePaths = {
  home: '/',
  about: '/about',
  'services-page': '/services',
  'methods-page': '/methods',
  prices: '/prices',
  'events-page': '/events',
  contacts: '/contacts',
  'art-therapy': '/art-therapy',
  rules: '/rules',
  privacy: '/privacy',
} as const

export const methodPath = (slug: string): string => `${pagePaths['methods-page']}/${slug}`

/** The part of the services page about what brings people to therapy. */
export const REQUESTS_ID = 'requests'
export const requestsPath = `${pagePaths['services-page']}#${REQUESTS_ID}`

export type PageSlug = keyof typeof pagePaths
