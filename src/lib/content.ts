import config from '@payload-config'
import { getPayload, type Where } from 'payload'
import { cache } from 'react'

import type { Config, ContactsPage, EventItem, Service, SiteSettings } from '@/payload-types'

import { bookableEvent, eventWithId } from './events/booking'
import type { PageSlug } from './paths'
import { fillGaps, getViewer } from './preview'

type Page<S extends PageSlug> = Config['globals'][S]

/** Access rules leave drafts out for a visitor. Only a signed-in person in the preview gets them. */
async function openContent() {
  const [payload, viewer] = await Promise.all([getPayload({ config }), getViewer()])
  return {
    payload,
    viewer,
    rights: { overrideAccess: false, user: viewer, draft: viewer !== null },
  }
}

async function findAll<S extends 'services' | 'methods' | 'events'>(
  collection: S,
  options: { sort: string; depth: 0 | 1; where?: Where },
): Promise<Config['collections'][S][]> {
  const { payload, viewer, rights } = await openContent()
  const { docs } = await payload.find({ collection, pagination: false, ...options, ...rights })
  const entries = docs as Config['collections'][S][]
  if (!viewer) return entries
  const { flattenedFields } = payload.collections[collection].config
  return entries.map((entry) => fillGaps(entry, flattenedFields))
}

/** Nothing when the page is not published. */
export const getPage = cache(async <S extends PageSlug>(slug: S): Promise<Page<S> | undefined> => {
  const { payload, viewer, rights } = await openContent()
  const page = (await payload.findGlobal({ slug, depth: 1, ...rights })) as Page<S>
  if (!viewer) return page._status === 'published' ? page : undefined
  const fields =
    payload.globals.config.find((global) => global.slug === slug)?.flattenedFields ?? []
  return fillGaps(page, fields)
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
export const getServices = cache(() => findAll('services', { sort: '_order', depth: 0 }))

export const getFirstMeeting = async (): Promise<Service | undefined> =>
  (await getServices()).find(({ kind }) => kind === 'introduction')

/** In the order of the admin panel. */
export const getMethods = cache(() => findAll('methods', { sort: '_order', depth: 1 }))

/** For a build, which has no request and therefore no preview. */
export async function getMethodSlugs(): Promise<string[]> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'methods',
    pagination: false,
    depth: 0,
    select: { slug: true },
    overrideAccess: false,
  })
  return docs.map(({ slug }) => slug)
}

/** The page is renewed every night, see the scheduled handler of worker.ts. */
export const getUpcomingEvents = () =>
  findAll('events', {
    where: {
      or: [
        { endsAt: { greater_than: new Date().toISOString() } },
        // Only a draft may have no date.
        { endsAt: { exists: false } },
      ],
    },
    sort: 'startsAt',
    depth: 1,
  })

/** With its story. By the last part of an address, and also when it is over. */
export const getEvent = cache(async (id: string): Promise<EventItem | undefined> => {
  const where = eventWithId(id)
  return where && (await findAll('events', { where, sort: 'startsAt', depth: 1 }))[0]
})

/** By the last part of an address. */
export const getBookableEvent = cache(async (id: string): Promise<EventItem | undefined> => {
  const where = bookableEvent(id)
  return where && (await findAll('events', { where, sort: 'startsAt', depth: 0 }))[0]
})

/** A relation is only a number when a visitor may not see the entry, and empty when it was deleted. */
export const isLoaded = <T extends object>(
  relation: T | number | null | undefined,
): relation is T => typeof relation === 'object' && relation !== null
