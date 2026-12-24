import { ui } from '@/content/ui.ru'
import type { AboutPage, ContactsPage } from '@/payload-types'

import { isLoaded, type Site } from './content'
import { pagePaths } from './paths'
import { photoUrl } from './photo'

const address = (path: string) => new URL(path, process.env.SERVER_URL).href

const website = ({ settings: { name } }: Site) => ({
  '@type': 'WebSite',
  '@id': address('/#website'),
  name,
  url: address(pagePaths.home),
  inLanguage: 'ru',
})

const person = ({ settings: { name }, contacts }: Site) => ({
  '@type': 'Person',
  '@id': address('/#person'),
  name,
  jobTitle: ui.profession,
  url: address(pagePaths.about),
  sameAs: contacts && [contacts.telegram, contacts.instagram],
})

const practice = ({ office, hours, telegram, instagram }: ContactsPage, name?: string) => ({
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

/** Who it is and where the office is: https://developers.google.com/search/docs/appearance/structured-data */
export const contactFacts = (site: Site) => ({
  '@graph': [person(site), ...(site.contacts ? [practice(site.contacts, site.settings.name)] : [])],
})

export const siteFacts = (site: Site) => ({
  '@graph': [website(site), ...contactFacts(site)['@graph']],
})

export const profileFacts = (site: Site, { lead, photo }: AboutPage) => ({
  '@type': 'ProfilePage',
  url: address(pagePaths.about),
  mainEntity: {
    ...person(site),
    description: lead,
    image: isLoaded(photo) && photo.filename ? address(photoUrl(photo.filename, 1200)) : undefined,
  },
})
