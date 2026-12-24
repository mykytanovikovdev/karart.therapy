import { ui } from '@/content/ui.ru'
import { pagePaths, type PageSlug } from '@/lib/paths'

import { JsonLd } from './JsonLd'

/** For search engines only: they show the path of a page instead of its address. */
export function Breadcrumbs({ slug, title }: { slug: PageSlug; title: string }) {
  const path = [
    { name: ui.pages.home, href: pagePaths.home },
    { name: title, href: pagePaths[slug] },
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
