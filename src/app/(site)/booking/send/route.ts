import config from '@payload-config'
import { getPayload, type Payload, type RequiredDataFromCollectionSlug } from 'payload'

import { ui } from '@/content/ui.ru'
import { getCloudflare } from '@/lib/cloudflare'
import { bookableEvent, formatEventDate } from '@/lib/event-booking'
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
import { MAX_REQUESTS_A_DAY } from '@/security/limits'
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

/** What the request says about the event. The form knows only its number. */
async function describeEvent(payload: Payload, id: string): Promise<string | undefined> {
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
  return docs[0] && `${docs[0].title}, ${formatEventDate(docs[0])}`
}

async function save(
  id: string,
  eventId: string,
  answers: Omit<RequiredDataFromCollectionSlug<'requests'>, 'id' | 'status' | 'purpose'>,
): Promise<Reply['outcome']> {
  const payload = await getPayload({ config })
  const { totalDocs } = await payload.count({
    collection: 'requests',
    where: { createdAt: { greater_than: new Date(Date.now() - DAY).toISOString() } },
  })
  if (totalDocs >= MAX_REQUESTS_A_DAY) return 'closed'

  const purpose = eventId ? await describeEvent(payload, eventId) : ui.booking.introduction
  if (!purpose) return 'eventClosed'

  try {
    await payload.create({
      collection: 'requests',
      data: { ...answers, purpose, id, status: 'new' },
    })
    return 'sent'
  } catch (error) {
    // The answer to the first attempt was lost on the way, and the visitor has pressed the button again.
    const sent = await payload.count({ collection: 'requests', where: { id: { equals: id } } })
    if (sent.totalDocs > 0) return 'sent'
    throw error
  }
}

/** The visitor does not wait for it, and the schedule in worker.ts repeats what has failed. */
const notify = (db: D1Database, id: string) =>
  notifyAbout(db, id).catch((error: unknown) => {
    console.error('Nobody was told about a request', error instanceof Error ? error.name : '')
  })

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
  try {
    const outcome = await save(id, readText(form, EVENT_FIELD), { ...answers, contactMethod })
    if (outcome === 'sent') ctx.waitUntil(notify(env.D1, id))
    return reply({ outcome })
  } catch (error) {
    // Only the kind of the error: its text may repeat what the visitor wrote.
    console.error('A request was not saved', error instanceof Error ? error.name : '')
    return reply({ outcome: 'unavailable' })
  }
}
