import { describe, expect, it } from 'vitest'

import { formatPrice, withFirstMeeting } from '@/lib/first-meeting'

const meeting = { duration: '1 час', priceFrom: 30, priceTo: null, currency: 'EUR' } as const

describe('the first meeting in a text', () => {
  it('is written with its length and price', () => {
    expect(withFirstMeeting('Приходи: {знакомство}. Поговорим.', meeting)).toBe(
      'Приходи: 1 час, €30. Поговорим.',
    )
    expect(withFirstMeeting('Приходи.', meeting)).toBe('Приходи.')
  })

  it('leaves no trace while the service is not published', () => {
    expect(withFirstMeeting('Приходи: {знакомство}. Поговорим.')).toBe('Приходи. Поговорим.')
    expect(withFirstMeeting('Первая встреча — {знакомство}.')).toBe('Первая встреча.')
  })
})

it('a price may be a range and in another currency', () => {
  expect(formatPrice({ priceFrom: 20, priceTo: 30, currency: 'EUR' })).toBe('€20–30')
  expect(formatPrice({ priceFrom: 70, priceTo: null, currency: 'GEL' })).toBe('70 лари')
})
