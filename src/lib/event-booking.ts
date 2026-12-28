import type { Where } from 'payload'

import type { EventItem } from '@/payload-types'

import { formatEventDay, formatEventTime } from './event-date'

/** A place can be booked until the event begins. */
export const isBookable = ({ startsAt }: Pick<EventItem, 'startsAt'>): boolean =>
  Date.parse(startsAt) > Date.now()

/** Nothing when the address cannot belong to an event, so the database is not asked about it. */
export const bookableEvent = (id: string): Where | undefined =>
  /^\d{1,9}$/.test(id)
    ? { id: { equals: Number(id) }, startsAt: { greater_than: new Date().toISOString() } }
    : undefined

export const formatEventDate = (event: Pick<EventItem, 'startsAt' | 'endsAt'>): string =>
  `${formatEventDay(event)}, ${formatEventTime(event)}`
