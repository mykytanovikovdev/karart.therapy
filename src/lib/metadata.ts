import type { Metadata } from 'next'

import type { Method } from '@/payload-types'

import { getBookableEvent, getEvent, getMethods, getPage, getSite, isLoaded } from './content'
import { formatEventDate, isOver } from './event-booking'
import { hasStory } from './event-story'
import { pageTitle } from './page-title'
import { eventBookingPath, eventPath, methodPath, pagePaths, type PageSlug } from './paths'
import { photoUrl } from './photo'

type Described = Pick<Method, 'title' | 'lead' | 'meta'>

async function describe(page: Described | undefined, path: string): Promise<Metadata> {
  if (!page) return {}

  const { settings } = await getSite()
  const title = page.meta?.title || pageTitle(page.title, settings.name)
  const description = page.meta?.description || page.lead
  const image = [page.meta?.image, settings.shareImage].find(isLoaded)

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: settings.name,
      locale: 'ru_RU',
      type: 'website',
      images: image?.filename
        ? [{ url: photoUrl(image.filename, 1200), alt: image.alt }]
        : undefined,
    },
  }
}

export const pageMetadata = async (slug: PageSlug): Promise<Metadata> =>
  describe(await getPage(slug), pagePaths[slug])

export const methodMetadata = async (slug: string): Promise<Metadata> =>
  describe(
    (await getMethods()).find((method) => method.slug === slug),
    methodPath(slug),
  )

/** The page stays after the event, but nobody should come to it from a search. */
export async function eventMetadata(id: string): Promise<Metadata> {
  const event = await getEvent(id)
  if (!event || !hasStory(event)) return {}
  const page = { title: event.title, lead: event.text, meta: { image: event.cover } }
  return {
    ...(await describe(page, eventPath(event.id))),
    ...(isOver(event) ? { robots: { index: false } } : {}),
  }
}

/** For a link sent in a chat. A search engine would keep the page long after the event. */
export async function bookingMetadata(id: string): Promise<Metadata> {
  const event = await getBookableEvent(id)
  if (!event) return {}
  const page = { title: event.title, lead: formatEventDate(event) }
  return { ...(await describe(page, eventBookingPath(event.id))), robots: { index: false } }
}
