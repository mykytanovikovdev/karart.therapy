import { editing } from '@/content/editing.ru'

import { pagePaths, type PageSlug } from '../paths'

interface EditLink {
  href: string
  label: string
}

const { menu } = editing
const list = (slug: string, label: string): EditLink => ({
  href: `/admin/collections/${slug}`,
  label,
})
const texts = (slug: PageSlug, label: string = menu.texts): EditLink => ({
  href: `/admin/globals/${slug}`,
  label,
})

/** Pages that show entries of a list besides their own texts. */
const lists: Partial<Record<PageSlug, EditLink>> = {
  home: list('methods', menu.methods),
  'methods-page': list('methods', menu.methods),
  'services-page': list('services', menu.services),
  prices: list('services', menu.services),
  'events-page': list('events', menu.events),
}

const slugs = Object.keys(pagePaths) as PageSlug[]

/** Where in the admin panel the page at this address is edited. Nothing for a page that does not exist. */
export function editLinks(pathname: string): EditLink[] {
  const page = slugs.find((slug) => pagePaths[slug] === pathname)
  if (page) return [texts(page), lists[page] ?? []].flat()

  const [, parent, entry] = /^(\/[a-z]+)\/([a-z\d-]+)$/.exec(pathname) ?? []
  if (!entry) return []
  if (parent === pagePaths['methods-page']) {
    return [
      { href: `/api/edit-method?slug=${entry}`, label: menu.method },
      texts('methods-page', menu.sharedTexts),
    ]
  }
  if (parent === pagePaths['events-page']) {
    return [{ href: `/admin/collections/events/${entry}`, label: menu.event }, texts('events-page')]
  }
  if (parent === pagePaths.booking) {
    return [{ href: `/admin/collections/events/${entry}`, label: menu.event }, texts('booking')]
  }
  return []
}

const listPages = new Map<string, PageSlug>([
  ['methods', 'methods-page'],
  ['services', 'services-page'],
  ['events', 'events-page'],
])

/** The page of the site that is edited at this address of the admin panel, or the home page. */
export function siteLink(pathname: string): string {
  const [, kind, slug = '', id] =
    /^\/admin\/(globals|collections)\/([a-z-]+)(?:\/(\d+))?/.exec(pathname) ?? []
  if (kind === 'collections' && slug === 'methods' && id) return `/api/open-method?id=${id}`
  if (kind === 'collections' && slug === 'events' && id) return `/api/open-event?id=${id}`
  const page = kind === 'globals' ? slugs.find((name) => name === slug) : listPages.get(slug)
  return pagePaths[page ?? 'home']
}
