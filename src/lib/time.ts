export const HOUR = 60 * 60 * 1000
export const DAY = 24 * HOUR

/** As the database keeps it. */
export const timeAgo = (duration: number): string => new Date(Date.now() - duration).toISOString()
