import { ui } from '@/content/ui.ru'
import type { ContactsPage } from '@/payload-types'

import type { Site } from './content'
import { pagePaths } from './paths'

const address = (path: string) => new URL(path, process.env.SERVER_URL).href

const practice = ({ office, hours, telegram, instagram }: ContactsPage, name: string) => ({
  '@type': 'LocalBusiness',
  '@id': address('/#practice'),
  name,
  url: address(pagePaths.home),
  address: {
    '@type': 'PostalAddress',
    streetAddress: office.street,
    addressLocality: office.city,
    addressCountry: 'GE',
  },
  hasMap: office.map,
  openingHoursSpecification: hours.days?.length
    ? {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: hours.days,
        opens: hours.opens,
        closes: hours.closes,
      }
    : undefined,
  sameAs: [telegram, instagram],
  founder: { '@id': address('/#person') },
})

/** Who it is, where the office is and how the site is called: https://developers.google.com/search/docs/appearance/structured-data */
export function siteFacts({ settings: { name = '' }, contacts }: Site) {
  return {
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': address('/#website'),
        name,
        url: address(pagePaths.home),
        inLanguage: 'ru',
      },
      {
        '@type': 'Person',
        '@id': address('/#person'),
        name,
        jobTitle: ui.profession,
        url: address(pagePaths.about),
        sameAs: contacts && [contacts.telegram, contacts.instagram],
      },
      ...(contacts ? [practice(contacts, name)] : []),
    ],
  }
}
