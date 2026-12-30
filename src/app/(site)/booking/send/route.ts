import config from '@payload-config'
import { getPayload, type Payload, type RequiredDataFromCollectionSlug, type Where } from 'payload'

import { ui } from '@/content/ui.ru'
import { getCloudflare } from '@/lib/cloudflare'
import { confirmRequest } from '@/lib/confirm-request'
import { bookableEvent, formatEventDate } from '@/lib/event-booking'
import type { BookedEvent } from '@/lib/letter'
import { notifyAbout } from '@/lib/notifications'
import {
  EVENT_FIELD,
  findMistakes,
  hasMistakes,
  readAnswers,
  readText,
  TOKEN_FIELD,
  TRAP_FIELD,
  type Reply,
} from '@/lib/request-form'
import { clientKey } from '@/security/client-key'
import { MAX_REQUESTS_A_DAY, MAX_REQUESTS_A_DAY_FROM_ONE } from '@/security/limits'
import { senderOf } from '@/security/sender'
import { isHuman } from '@/security/turnstile'

const DAY = 24 * 60 * 60 * 1000
const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/

const STATUS: Record<Reply['outcome'], number> = {
  sent: 200,
  mistakes: 400,
  notChecked: 403,
  eventClosed: 410,
  tooOften: 429,
  closed: 503,
  unavailable: 503,
}

const reply = (body: Reply) =>
  Response.json(body, { status: STATUS[body.outcome], headers: { 'cache-control': 'no-store' } })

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

async function save(id: string, eventId: string, answers: SavedAnswers): Promise<Result> {
  const payload = await getPayload({ config })
  const count = async (where: Where) =>
    (await payload.count({ collection: 'requests', where })).totalDocs
  const createdAt = { greater_than: new Date(Date.now() - DAY).toISOString() }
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

/** The visitor does not wait for it, and the schedule in worker.ts repeats what has failed. */
const notify = (db: D1Database, id: string) =>
  notifyAbout(db, id).catch((error: unknown) => {
    console.error('Nobody was told about a request', error instanceof Error ? error.name : '')
  })

/** The page has already said thank you, so a letter that failed is not repeated. */
const reportNoLetter = (error: unknown) => {
  const { code, name } = error as Partial<Error & { code: string }>
  console.error('A visitor got no letter', code ?? name)
}

/** Takes a request from the form. The order of the checks: docs/request-form.md. */
export async function POST(request: Request): Promise<Response> {
  const { env, ctx } = await getCloudflare()
  const address = request.headers.get('cf-connecting-ip') ?? ''
  const { success } = await env.REQUEST_RATE_LIMITER.limit({ key: clientKey(address) })
  if (!success) return reply({ outcome: 'tooOften' })

  const form = await request.formData().catch(() => undefined)
  if (!form) return reply({ outcome: 'mistakes' })
  if (readText(form, TRAP_FIELD)) return reply({ outcome: 'sent' })

  const mistakes = findMistakes(form)
  const { contactMethod, ...answers } = readAnswers(form)
  if (!contactMethod || hasMistakes(mistakes)) return reply({ outcome: 'mistakes', mistakes })
  if (!(await isHuman(readText(form, TOKEN_FIELD), address)))
    return reply({ outcome: 'notChecked' })

  const attempt = readText(form, 'id')
  const id = UUID.test(attempt) ? attempt : crypto.randomUUID()
  const eventId = readText(form, EVENT_FIELD)
  const take = async (): Promise<Response> => {
    try {
      const { outcome, confirm } = await save(id, eventId, {
        ...answers,
        contactMethod,
        sender: await senderOf(address),
      })
      if (outcome === 'sent') ctx.waitUntil(notify(env.D1, id))
      if (confirm) ctx.waitUntil(confirm(env).catch(reportNoLetter))
      return reply({ outcome })
    } catch (error) {
      // Only the kind of the error: its text may repeat what the visitor wrote.
      console.error('A request was not saved', error instanceof Error ? error.name : '')
      return reply({ outcome: 'unavailable' })
    }
  }

  // Somebody who leaves the page in the middle still gets everything that follows the saving.
  const answer = take()
  ctx.waitUntil(answer)
  return answer
}
