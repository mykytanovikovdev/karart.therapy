import { expect, it } from 'vitest'

import { leaveWww } from '@/lib/main-address'

const SITE = 'https://example.com'
const target = (address: string) => leaveWww(address, SITE)?.headers.get('location')

it('www leads to the same page of the site', () => {
  expect(leaveWww('https://www.example.com/', SITE)?.status).toBe(301)
  expect(target('http://www.example.com/booking/1?a=b')).toBe('https://example.com/booking/1?a=b')
})

it('www never leads to another site', () => {
  for (const path of ['//evil.com', '/\\evil.com', '/@evil.com', '/%2F%2Fevil.com']) {
    expect(new URL(String(target(`https://www.example.com${path}`))).host).toBe('example.com')
  }
})

it('other addresses stay', () => {
  for (const host of [
    'example.com',
    'www.example.com.evil.com',
    'wwwxexample.com',
    'a.workers.dev',
  ]) {
    expect(leaveWww(`https://${host}/`, SITE)).toBeUndefined()
  }
})
