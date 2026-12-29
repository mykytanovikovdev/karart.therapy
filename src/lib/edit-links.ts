import { ui } from '@/content/ui.ru'

import { pagePaths, type PageSlug } from './paths'

interface EditLink {
  href: string
  label: string
}

const { menu } = ui.editing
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
  if (parent === pagePaths.booking) {
    return [{ href: `/admin/collections/events/${entry}`, label: menu.event }, texts('booking')]
  }
  return []
}
