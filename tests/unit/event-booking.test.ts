import { expect, it } from 'vitest'

import { bookableEvent, isBookable } from '@/lib/event-booking'

const inHours = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString()

it('a place can be booked until the event begins', () => {
  expect(isBookable({ startsAt: inHours(0.1) })).toBe(true)
  expect(isBookable({ startsAt: inHours(-0.1) })).toBe(false)
  // The words of the preview about a missing date.
  expect(isBookable({ startsAt: 'no start' })).toBe(false)
})

it.each(['', '0x1', '1 or 1=1', '-1', '1.5', '٣', '9'.repeat(10)])(
  'the database is not asked about %j',
  (id) => {
    expect(bookableEvent(id)).toBeUndefined()
  },
)
