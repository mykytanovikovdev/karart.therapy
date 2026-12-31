import { expect, it } from 'vitest'

import { bookableEvent, eventPlace, eventWithId, isBookable, isOver } from '@/lib/events/booking'
import type { ContactsPage } from '@/payload-types'

const inHours = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString()

it('a place can be booked until the event begins', () => {
  expect(isBookable({ startsAt: inHours(0.1) })).toBe(true)
  expect(isBookable({ startsAt: inHours(-0.1) })).toBe(false)
  // The words of the preview about a missing date.
  expect(isBookable({ startsAt: 'no start' })).toBe(false)
})

it('an event is over when it has ended, not when it has begun', () => {
  expect(isOver({ endsAt: inHours(0.1) })).toBe(false)
  expect(isOver({ endsAt: inHours(-0.1) })).toBe(true)
  expect(isOver({ endsAt: 'no end' })).toBe(false)
})

it.each(['', '0', '007', '0x1', '1 or 1=1', '-1', '1.5', '٣', '9'.repeat(10)])(
  'the database is not asked about %j',
  (id) => {
    expect(eventWithId(id)).toBeUndefined()
    expect(bookableEvent(id)).toBeUndefined()
  },
)

it('an event is in the office unless it says otherwise', () => {
  const contacts = { office: { city: 'Примерск', street: 'Выдуманная улица, 1' } } as ContactsPage
  expect(eventPlace({ place: '' }, contacts)).toBe('Примерск, Выдуманная улица, 1')
  expect(eventPlace({ place: 'Парк' }, contacts)).toBe('Парк')
  expect(eventPlace({ place: null }, undefined)).toBeUndefined()
})
