import { ui } from '@/content/ui.ru'
import { pagePaths, type PageSlug } from '@/lib/paths'

import { JsonLd } from './JsonLd'

interface BreadcrumbsProps {
  slug: PageSlug
  title: string
  /** Its page lies below this one. */
  entry?: { title: string; href: string }
}

/** For search engines only: they show the path of a page instead of its address. */
export function Breadcrumbs({ slug, title, entry }: BreadcrumbsProps) {
  const path = [
    { name: ui.pages.home, href: pagePaths.home },
    { name: title, href: pagePaths[slug] },
    ...(entry ? [{ name: entry.title, href: entry.href }] : []),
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
