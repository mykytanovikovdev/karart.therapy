import type { NavGroupType } from '@payloadcms/ui/shared'

/** As in the menu of the site. A list goes before the texts of the page that shows it. */
const ORDER = [
  'home',
  'about',
  'methods',
  'methods-page',
  'services',
  'services-page',
  'prices',
  'events',
  'events-page',
  'contacts',
  'booking',
  'art-therapy',
  'rules',
  'privacy',
]

const rank = (slug: string) => (ORDER.includes(slug) ? ORDER.indexOf(slug) : ORDER.length)

/** Payload always puts collections before globals, whatever their order in the config is. */
export const inSiteOrder = (groups: NavGroupType[]): NavGroupType[] =>
  groups.map((group) => ({
    ...group,
    entities: [...group.entities].sort((a, b) => rank(a.slug) - rank(b.slug)),
  }))
