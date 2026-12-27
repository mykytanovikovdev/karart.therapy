import { ui } from '@/content/ui.ru'
import { methodPath, pagePaths, type PageSlug } from '@/lib/paths'

import type { Method } from '@/payload-types'

import { JsonLd } from './JsonLd'

interface BreadcrumbsProps {
  slug: PageSlug
  title: string
  /** Its page lies below the list of directions. */
  method?: Pick<Method, 'slug' | 'title'>
}

/** For search engines only: they show the path of a page instead of its address. */
export function Breadcrumbs({ slug, title, method }: BreadcrumbsProps) {
  const path = [
    { name: ui.pages.home, href: pagePaths.home },
    { name: title, href: pagePaths[slug] },
    ...(method ? [{ name: method.title, href: methodPath(method.slug) }] : []),
  ]
  const data = {
    '@type': 'BreadcrumbList',
    itemListElement: path.map(({ name, href }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: new URL(href, process.env.SERVER_URL).href,
    })),
  }

  return <JsonLd data={data} />
}
