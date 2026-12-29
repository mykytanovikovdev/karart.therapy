import { expect, it } from 'vitest'

import { editLinks } from '@/lib/edit-links'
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
  expect(hrefs('/booking/7')[0]).toBe('/admin/collections/events/7')
})

it.each(['/nothing', '/about/me', '/methods/sand/more', '/methods/a&slug=b'])(
  'there is nothing to edit at %s',
  (path) => {
    expect(editLinks(path)).toEqual([])
  },
)
