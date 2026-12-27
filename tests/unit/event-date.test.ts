import { expect, it } from 'vitest'

import { formatEventDay, formatEventTime } from '@/lib/event-date'

it('the date and the time of an event are those of the office', () => {
  // In UTC it is still the day before.
  const event = { startsAt: '2027-01-16T21:30:00.000Z', endsAt: '2027-01-17T01:00:00.000Z' }
  expect(formatEventDay(event)).toBe('17 января')
  expect(formatEventTime(event)).toBe('воскресенье, 01:30–05:00')
})
