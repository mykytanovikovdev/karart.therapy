import { getCloudflare } from '@/lib/cloudflare'
import { acceptRequest } from '@/lib/requests/accept'
import {
  EVENT_FIELD,
  findMistakes,
  hasMistakes,
  readAnswers,
  readText,
  TOKEN_FIELD,
  TRAP_FIELD,
  type Reply,
} from '@/lib/requests/form'
import { notifyAbout } from '@/lib/requests/notifications'
import { clientKey } from '@/security/client-key'
import { senderOf } from '@/security/sender'
import { isHuman } from '@/security/turnstile'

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
      const { outcome, confirm } = await acceptRequest(id, eventId, {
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
