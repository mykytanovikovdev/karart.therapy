import { ui } from '../content/ui.ru'
import type { VisitorRequest } from '../payload-types'
import { MAX_NOTIFICATIONS_AN_HOUR } from '../security/limits'

import { hasBot, sendMessage, type Message } from './telegram'

const HOUR = 60 * 60 * 1000
const REQUESTS_PATH = '/admin/collections/requests'

interface Row {
  id: string
  name: string
  contact_method: VisitorRequest['contactMethod']
}

interface Words {
  one: string
  many: (count: number) => string
}

const ago = (time: number) => new Date(Date.now() - time).toISOString()

function describe(rows: Row[], { one, many }: Words): Message {
  const { details, open, openAll } = ui.notifications
  const list = new URL(REQUESTS_PATH, process.env.SERVER_URL).href
  const [row] = rows
  if (!row || rows.length > 1) {
    return { text: many(rows.length), button: { text: openAll, url: list } }
  }
  return {
    text: `${one}\n${details(row.name, ui.booking.contactMethods[row.contact_method])}`,
    quote: row.name,
    button: { text: open, url: `${list}/${row.id}` },
  }
}

/**
 * Marks the requests before the message goes out, so two runs never take the same one, and takes
 * the mark back when it did not. Straight SQL, because the schedule runs outside Next.js.
 */
async function announce(
  db: D1Database,
  mark: 'notified_at' | 'reminded_at',
  words: Words,
  condition: string,
  ...values: (string | number)[]
): Promise<void> {
  if (!hasBot()) return
  const { results } = await db
    .prepare(
      `UPDATE requests SET ${mark} = ? WHERE ${mark} IS NULL AND status = 'new' AND ${condition}
       RETURNING id, name, contact_method`,
    )
    .bind(new Date().toISOString(), ...values)
    .all<Row>()
  if (results.length === 0 || (await sendMessage(describe(results, words)))) return

  await db
    .prepare(`UPDATE requests SET ${mark} = NULL WHERE id IN (SELECT value FROM json_each(?))`)
    .bind(JSON.stringify(results.map(({ id }) => id)))
    .run()
}

/** Above the limit a request waits for the next summary. */
export const notifyAbout = (db: D1Database, id: string) =>
  announce(
    db,
    'notified_at',
    ui.notifications.arrived,
    'id = ? AND (SELECT count(*) FROM requests WHERE notified_at > ?) < ?',
    id,
    ago(HOUR),
    MAX_NOTIFICATIONS_AN_HOUR,
  )

/** Those above the limit and those that Telegram did not take, in one message. */
export const notifyAboutRest = (db: D1Database) =>
  announce(db, 'notified_at', ui.notifications.arrived, 'TRUE')

export const remindAboutWaiting = (db: D1Database) =>
  announce(db, 'reminded_at', ui.notifications.waiting, 'notified_at < ?', ago(24 * HOUR))
