import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

import type {
  Config,
  ContactsPage,
  EventItem,
  Method,
  Service,
  SiteSettings,
} from '@/payload-types'

import type { PageSlug } from './paths'

type Page<S extends PageSlug> = Config['globals'][S]

/** What a visitor may see: the access rules leave drafts out. Nothing when the page is not published. */
export const getPage = cache(async <S extends PageSlug>(slug: S): Promise<Page<S> | undefined> => {
  const payload = await getPayload({ config })
  const page = (await payload.findGlobal({ slug, depth: 1, overrideAccess: false })) as Page<S>
  return page._status === 'published' ? page : undefined
})

export interface Site {
  settings: Partial<SiteSettings>
  contacts?: ContactsPage
}

/** Shared by every page. A new database has none of it yet. */
export const getSite = cache(async (): Promise<Site> => {
  const payload = await getPayload({ config })
  const [settings, contacts] = await Promise.all([
    payload.findGlobal({ slug: 'site-settings', depth: 1, overrideAccess: false }),
    getPage('contacts'),
  ])
  return { settings, contacts }
})

/** In the order of the admin panel. */
export const getServices = cache(async (): Promise<Service[]> => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'services',
    sort: '_order',
    pagination: false,
    depth: 0,
    overrideAccess: false,
  })
  return docs
})

export const getFirstMeeting = async (): Promise<Service | undefined> =>
  (await getServices()).find(({ kind }) => kind === 'introduction')

/** In the order of the admin panel. */
export const getMethods = cache(async (): Promise<Method[]> => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'methods',
    sort: '_order',
    pagination: false,
    depth: 1,
    overrideAccess: false,
  })
  return docs
})

/** The page is renewed every night, see the scheduled handler of worker.ts. */
export async function getUpcomingEvents(): Promise<EventItem[]> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'events',
    where: { endsAt: { greater_than: new Date().toISOString() } },
    sort: 'startsAt',
    pagination: false,
    depth: 0,
    overrideAccess: false,
  })
  return docs
}

/** A relation is only a number when a visitor may not see the entry, and empty when it was deleted. */
export const isLoaded = <T extends object>(
  relation: T | number | null | undefined,
): relation is T => typeof relation === 'object' && relation !== null
