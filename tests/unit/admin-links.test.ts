import { expect, it } from 'vitest'

import { editLinks, siteLink } from '@/lib/admin/links'
import { pagePaths } from '@/lib/paths'

const hrefs = (pathname: string) => editLinks(pathname).map(({ href }) => href)

it.each(Object.entries(pagePaths))('the page %s leads to its texts', (slug, path) => {
  expect(hrefs(path)[0]).toBe(`/admin/globals/${slug}`)
})

it('a page that shows a list leads to the list, too', () => {
  expect(hrefs('/prices')).toEqual(['/admin/globals/prices', '/admin/collections/services'])
})

it('the page of one entry leads to the entry first', () => {
  expect(hrefs('/methods/sand')[0]).toBe('/api/edit-method?slug=sand')
  expect(hrefs('/events/7')).toEqual(['/admin/collections/events/7', '/admin/globals/events-page'])
  expect(hrefs('/booking/7')[0]).toBe('/admin/collections/events/7')
})

it.each(['/nothing', '/about/me', '/methods/sand/more', '/methods/a&slug=b'])(
  'there is nothing to edit at %s',
  (path) => {
    expect(editLinks(path)).toEqual([])
  },
)

it.each(Object.entries(pagePaths))('the texts of %s lead back to the page', (slug, path) => {
  expect(siteLink(`/admin/globals/${slug}`)).toBe(path)
})

it.each([
  ['/admin/collections/services/4', '/services'],
  ['/admin/collections/events', '/events'],
  ['/admin/collections/events/create', '/events'],
  ['/admin/collections/events/7', '/api/open-event?id=7'],
  ['/admin/collections/methods', '/methods'],
  ['/admin/collections/methods/3', '/api/open-method?id=3'],
  ['/admin/collections/methods/3/versions', '/api/open-method?id=3'],
  ['/admin/collections/requests/5b1c', '/'],
  ['/admin/globals/site-settings', '/'],
  ['/admin', '/'],
])('%s leads to %s', (admin, site) => {
  expect(siteLink(admin)).toBe(site)
})
