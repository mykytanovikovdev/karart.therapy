import type { MetadataRoute } from 'next'

import { getMethods, getPage, getUpcomingEvents } from '@/lib/content'
import { hasStory } from '@/lib/events/story'
import { eventPath, methodPath, pagePaths, type PageSlug } from '@/lib/paths'
import { siteAddress } from '@/lib/search/site-address'

/** Published pages only. Renewed together with them, see docs/search.md. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [pages, methods, events] = await Promise.all([
    Promise.all((Object.keys(pagePaths) as PageSlug[]).map(getPage)),
    getMethods(),
    getUpcomingEvents(),
  ])
  const entry = (path: string, updatedAt?: string | null) => ({
    url: siteAddress(path),
    lastModified: updatedAt ?? undefined,
  })

  return [
    ...Object.values(pagePaths).flatMap((path, index) => {
      const page = pages[index]
      return page ? [entry(path, page.updatedAt)] : []
    }),
    ...methods.map(({ slug, updatedAt }) => entry(methodPath(slug), updatedAt)),
    ...events.filter(hasStory).map(({ id, updatedAt }) => entry(eventPath(id), updatedAt)),
  ]
}
