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

export type PageSlug = keyof typeof pagePaths
