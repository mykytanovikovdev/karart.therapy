import type { Payload } from 'payload'

import { MAX_LETTERS_A_DAY } from '@/security/limits'

import { writeLetter, type BookedEvent } from './letter'

const DAY = 24 * 60 * 60 * 1000

/** Counts the request itself, too: it is already saved. */
async function hasEnoughLetters(payload: Payload, address: string): Promise<boolean> {
  const { totalDocs } = await payload.count({
    collection: 'requests',
    where: {
      createdAt: { greater_than: new Date(Date.now() - DAY).toISOString() },
      or: [{ contact: { equals: address } }, { confirmationEmail: { equals: address } }],
    },
  })
  return totalDocs > MAX_LETTERS_A_DAY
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
