/** Address of the page that each global describes. */
export const pagePaths = {
  home: '/',
  about: '/about',
  'services-page': '/services',
  'methods-page': '/methods',
  prices: '/prices',
  'events-page': '/events',
  contacts: '/contacts',
  booking: '/booking',
  'art-therapy': '/art-therapy',
  rules: '/rules',
  privacy: '/privacy',
} as const

/** What an editor may type as the address of a direction. */
export const METHOD_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/

export const methodPath = (slug: string): string => `${pagePaths['methods-page']}/${slug}`

/** The page with the story of an event. */
export const eventPath = (id: number): string => `${pagePaths['events-page']}/${id}`

/** The page where a person books a place at an event. */
export const eventBookingPath = (id: number): string => `${pagePaths.booking}/${id}`

/** Where the form sends a request: the only address where a visitor may send anything. */
export const SEND_REQUEST_PATH = `${pagePaths.booking}/send`

/** The part of the services page about what brings people to therapy. */
export const REQUESTS_ID = 'requests'
export const requestsPath = `${pagePaths['services-page']}#${REQUESTS_ID}`

export type PageSlug = keyof typeof pagePaths
