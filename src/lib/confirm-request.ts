import type { Payload, Where } from 'payload'

import { MAX_LETTERS_A_DAY, MAX_LETTERS_A_DAY_TO_ONE } from '@/security/limits'

import { writeLetter, type BookedEvent } from './letter'

const DAY = 24 * 60 * 60 * 1000

/** The request itself is already saved and counts, too. */
async function hasEnoughLetters(payload: Payload, address: string): Promise<boolean> {
  const createdAt = { greater_than: new Date(Date.now() - DAY).toISOString() }
  const count = async (or: Where[]) =>
    (await payload.count({ collection: 'requests', where: { createdAt, or } })).totalDocs

  const [toOne, toAll] = await Promise.all([
    count([{ contact: { equals: address } }, { confirmationEmail: { equals: address } }]),
    count([{ contactMethod: { equals: 'email' } }, { confirmationEmail: { exists: true } }]),
  ])
  return toOne > MAX_LETTERS_A_DAY_TO_ONE || toAll > MAX_LETTERS_A_DAY
}

/** Tells the visitor that the request has arrived, see docs/letter.md. */
export async function confirmRequest(
  payload: Payload,
  { EMAIL, LETTERS_FROM }: Pick<CloudflareEnv, 'EMAIL' | 'LETTERS_FROM'>,
  address: string,
  event?: BookedEvent,
): Promise<void> {
  if (await hasEnoughLetters(payload, address)) return

  const [{ name }, contacts] = await Promise.all([
    payload.findGlobal({ slug: 'site-settings', depth: 0, select: { name: true } }),
    payload.findGlobal({
      slug: 'contacts',
      depth: 0,
      select: { telegram: true, instagram: true },
      overrideAccess: false,
    }),
  ])
  await EMAIL.send({
    to: address,
    from: { email: LETTERS_FROM, name },
    ...writeLetter({ sender: name, contacts: contacts.telegram ? contacts : undefined, event }),
    headers: { 'Auto-Submitted': 'auto-generated' },
  })
}
