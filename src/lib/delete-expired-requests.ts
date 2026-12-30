export const REQUEST_LIFETIME_DAYS = 90

const DAY = 24 * 60 * 60 * 1000

/** Straight SQL: the scheduled handler of the Worker runs outside Next.js, where Payload lives. */
export async function deleteExpiredRequests(db: D1Database): Promise<void> {
  const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString()
  await db.batch([
    db.prepare('DELETE FROM requests WHERE created_at < ?').bind(ago(REQUEST_LIFETIME_DAYS)),
    // The limit of a day does not need it any more.
    db
      .prepare('UPDATE requests SET sender = NULL WHERE sender IS NOT NULL AND created_at < ?')
      .bind(ago(1)),
  ])
}
