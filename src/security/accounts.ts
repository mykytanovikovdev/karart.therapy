import { ui } from '../content/ui.ru'
import { hasBot, sendMessage } from '../lib/telegram'

import { getAccessIdentity, type AccessIdentity } from './cloudflare-access'

/** Access may let in a person who has no account. */
export async function hasAccount(db: D1Database, headers: Headers): Promise<boolean> {
  const identity = await getAccessIdentity(headers)
  if (!identity) return false
  const account = db.prepare('SELECT 1 FROM users WHERE email = ?').bind(identity.email)
  return (await account.first()) !== null
}

const DEVICES = ['iPhone', 'iPad', 'Android', 'Mac', 'Windows', 'Linux']
const COUNTRY = /^[A-Z]{2}$/

/** The latest forty: several devices take turns, and an earlier sign-in may come to the admin panel after a later one. */
const REPORTED_LENGTH = 40 * (new Date(0).toISOString().length + 1)

/**
 * One message about one sign-in. Access gives every sign-in a token of its own, a page of the admin panel sends
 * many requests with it at once, and only the first of them changes the row.
 */
export async function noteSignIn(
  db: D1Database,
  { email, signedInAt, country }: AccessIdentity,
  userAgent: string,
): Promise<void> {
  const isNew = await db
    .prepare(
      `UPDATE users SET
         last_sign_in = max(coalesce(last_sign_in, ''), ?1),
         reported_sign_ins = substr(?1 || ' ' || coalesce(reported_sign_ins, ''), 1, ?3)
       WHERE email = ?2 AND instr(coalesce(reported_sign_ins, ''), ?1) = 0 RETURNING id`,
    )
    .bind(signedInAt.toISOString(), email, REPORTED_LENGTH)
    .first()
  if (!isNew || !hasBot()) return

  const { text, unknown } = ui.notifications.signIn
  const region =
    typeof country === 'string' && COUNTRY.test(country)
      ? new Intl.DisplayNames(['ru'], { type: 'region' }).of(country)
      : undefined
  const device = DEVICES.find((name) => userAgent.includes(name))
  await sendMessage({ text: text(email, device ?? unknown, region ?? unknown) })
}
