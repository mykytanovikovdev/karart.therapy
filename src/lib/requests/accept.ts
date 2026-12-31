import config from '@payload-config'
import { getPayload, type Payload, type RequiredDataFromCollectionSlug, type Where } from 'payload'

import { ui } from '@/content/ui.ru'
import { bookableEvent, formatEventDate } from '@/lib/events/booking'
import { DAY, timeAgo } from '@/lib/time'
import { MAX_REQUESTS_A_DAY, MAX_REQUESTS_A_DAY_FROM_ONE } from '@/security/limits'

import { confirmRequest } from './confirm'
import type { Reply } from './form'
import type { BookedEvent } from './letter'

/** The form knows only the number of the event. */
async function findEvent(payload: Payload, id: string): Promise<BookedEvent | undefined> {
  const where = bookableEvent(id)
  if (!where) return undefined
  const { docs } = await payload.find({
    collection: 'events',
    where,
    limit: 1,
    pagination: false,
    depth: 0,
    select: { title: true, startsAt: true, endsAt: true },
    overrideAccess: false,
  })
  return docs[0]
}

type SavedAnswers = Omit<RequiredDataFromCollectionSlug<'requests'>, 'id' | 'status' | 'purpose'>

interface Result {
  outcome: Reply['outcome']
  /** Not for a copy of a saved request: its letter has already been sent. */
  confirm?: (env: CloudflareEnv) => Promise<void>
}

/** Saves a request that has passed the checks, unless a limit of the day or a copy of it is in the way. */
export async function acceptRequest(
  id: string,
  eventId: string,
  answers: SavedAnswers,
): Promise<Result> {
  const payload = await getPayload({ config })
  const count = async (where: Where) =>
    (await payload.count({ collection: 'requests', where })).totalDocs
  const createdAt = { greater_than: timeAgo(DAY) }
  const [sentToday, sentByOne, copies] = await Promise.all([
    count({ createdAt }),
    count({ createdAt, sender: { equals: answers.sender } }),
    count({ id: { equals: id } }),
  ])
  // The answer to the first attempt was lost on the way, and the visitor has pressed the button again.
  if (copies > 0) return { outcome: 'sent' }
  if (sentToday >= MAX_REQUESTS_A_DAY || sentByOne >= MAX_REQUESTS_A_DAY_FROM_ONE) {
    return { outcome: 'closed' }
  }

  const event = eventId ? await findEvent(payload, eventId) : undefined
  if (eventId && !event) return { outcome: 'eventClosed' }
  const purpose = event ? `${event.title}, ${formatEventDate(event)}` : ui.booking.introduction

  try {
    await payload.create({
      collection: 'requests',
      data: { ...answers, purpose, id, status: 'new' },
    })
  } catch (error) {
    // Both attempts came at the same moment.
    if ((await count({ id: { equals: id } })) > 0) return { outcome: 'sent' }
    throw error
  }

  const address = answers.contactMethod === 'email' ? answers.contact : answers.confirmationEmail
  return {
    outcome: 'sent',
    confirm: address ? (env) => confirmRequest(payload, env, address, event) : undefined,
  }
}
