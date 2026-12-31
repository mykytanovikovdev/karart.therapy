import { DAY, timeAgo } from '../time'

export const REQUEST_LIFETIME_DAYS = 90

/** Straight SQL: the scheduled handler of the Worker runs outside Next.js, where Payload lives. */
export async function deleteExpiredRequests(db: D1Database): Promise<void> {
  await db.batch([
    db
      .prepare('DELETE FROM requests WHERE created_at < ?')
      .bind(timeAgo(REQUEST_LIFETIME_DAYS * DAY)),
    // The limit of a day does not need it any more.
    db
      .prepare('UPDATE requests SET sender = NULL WHERE sender IS NOT NULL AND created_at < ?')
      .bind(timeAgo(DAY)),
  ])
}
