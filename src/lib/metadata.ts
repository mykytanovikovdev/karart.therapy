import type { Metadata } from 'next'

import { ui } from '@/content/ui.ru'
import type { Method } from '@/payload-types'

import { getBookableEvent, getEvent, getMethods, getPage, getSite, isLoaded } from './content'
import { formatEventDate, isOver } from './event-booking'
import { hasStory } from './event-story'
import { pageTitle } from './page-title'
import { eventBookingPath, eventPath, methodPath, pagePaths, type PageSlug } from './paths'
import { photoUrl } from './photo'

type Described = Pick<Method, 'title' | 'lead' | 'meta'>

/** What the browser shows instead of a page that is not published. */
const notFound: Metadata = { title: ui.notFound.title }

/** The picture for a link: chosen for the search, then the photo of the page, then the one of the whole site. */
async function describe(
  page: Described | undefined,
  path: string,
  photo?: Method['photo'] | null,
): Promise<Metadata> {
  if (!page) return notFound

  const { settings } = await getSite()
  const title = page.meta?.title || pageTitle(page.title, settings.name)
  const description = page.meta?.description || page.lead
  const image = [page.meta?.image, photo, settings.shareImage].find(isLoaded)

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

export async function aboutMetadata(): Promise<Metadata> {
  const page = await getPage('about')
  return describe(page, pagePaths.about, page?.photo)
}

export async function methodMetadata(slug: string): Promise<Metadata> {
  const method = (await getMethods()).find((item) => item.slug === slug)
  return describe(method, methodPath(slug), method?.photo)
}

/** The page stays after the event, but nobody should come to it from a search. */
export async function eventMetadata(id: string): Promise<Metadata> {
  const event = await getEvent(id)
  if (!event || !hasStory(event)) return notFound
  const page = { title: event.title, lead: event.text }
  return {
    ...(await describe(page, eventPath(event.id), event.cover)),
    ...(isOver(event) ? { robots: { index: false } } : {}),
  }
}

/** For a link sent in a chat. A search engine would keep the page long after the event. */
export async function bookingMetadata(id: string): Promise<Metadata> {
  const event = await getBookableEvent(id)
  if (!event) return notFound
  const page = { title: event.title, lead: formatEventDate(event) }
  return { ...(await describe(page, eventBookingPath(event.id))), robots: { index: false } }
}
