export const REQUEST_LIFETIME_DAYS = 90

const DAY = 24 * 60 * 60 * 1000

/** Straight SQL: the scheduled handler of the Worker runs outside Next.js, where Payload lives. */
export async function deleteExpiredRequests(db: D1Database): Promise<void> {
  const oldest = new Date(Date.now() - REQUEST_LIFETIME_DAYS * DAY).toISOString()
  await db.prepare('DELETE FROM requests WHERE created_at < ?').bind(oldest).run()
}
