import type { Where } from 'payload'

import type { ContactsPage, EventItem } from '@/payload-types'

import { formatEventDay, formatEventTime } from './event-date'

/** A place can be booked until the event begins. */
export const isBookable = ({ startsAt }: Pick<EventItem, 'startsAt'>): boolean =>
  Date.parse(startsAt) > Date.now()

/** An event that goes on is not over, and neither is a draft without a date. */
export const isOver = ({ endsAt }: Pick<EventItem, 'endsAt'>): boolean =>
  Date.parse(endsAt) <= Date.now()

/** Nothing when the address cannot belong to an event, so the database is not asked about it. */
export const eventWithId = (id: string): Where | undefined =>
  /^[1-9]\d{0,8}$/.test(id) ? { id: { equals: Number(id) } } : undefined

export const bookableEvent = (id: string): Where | undefined => {
  const event = eventWithId(id)
  return event && { ...event, startsAt: { greater_than: new Date().toISOString() } }
}

/** In the office, unless the event says otherwise. */
export const eventPlace = (
  { place }: Pick<EventItem, 'place'>,
  contacts: Pick<ContactsPage, 'office'> | undefined,
): string | undefined => place || (contacts && `${contacts.office.city}, ${contacts.office.street}`)

export const formatEventDate = (event: Pick<EventItem, 'startsAt' | 'endsAt'>): string =>
  `${formatEventDay(event)}, ${formatEventTime(event)}`
