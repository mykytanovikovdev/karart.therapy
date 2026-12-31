import { expect, it } from 'vitest'

import { asClockTime, formatEventDay, formatEventTime } from '@/lib/events/date'

it('the date and the time of an event are those of the office', () => {
  // In UTC it is still the day before.
  const event = { startsAt: '2027-01-16T21:30:00.000Z', endsAt: '2027-01-17T01:00:00.000Z' }
  expect(formatEventDay(event)).toBe('17 января')
  expect(formatEventTime(event)).toBe('воскресенье, 01:30–05:00')
})

it('an event longer than a day names its last day', () => {
  const event = { startsAt: '2027-01-16T06:00:00.000Z', endsAt: '2027-01-17T14:00:00.000Z' }
  expect(formatEventTime(event)).toBe('суббота, 10:00 — 17 января, 18:00')
})

it('a missing date of a draft is replaced with the words about it', () => {
  const event = { startsAt: 'no start', endsAt: '2027-01-17T01:00:00.000Z' }
  expect(formatEventDay(event)).toBe('no start')
  expect(formatEventTime(event)).toBe('no start, no start–05:00')
})

it('shows the clock of Batumi to a calendar that counts in the time of the browser', () => {
  const clock = asClockTime('2026-12-31T21:30:00.000Z')
  expect(clock).toEqual(new Date(2027, 0, 1, 1, 30))
})
