import type { EventItem } from '@/payload-types'

/** The time is always that of the office, wherever the page is rendered. */
const inBatumi = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('ru', { timeZone: 'Asia/Tbilisi', ...options })

const day = inBatumi({ day: 'numeric', month: 'long' })
const weekday = inBatumi({ weekday: 'long' })
const time = inBatumi({ hour: '2-digit', minute: '2-digit' })

/** In a draft the date may be missing, and the words about that stay: see fillGaps in preview.ts. */
const format = (formatter: Intl.DateTimeFormat, date: string): string =>
  Number.isNaN(Date.parse(date)) ? date : formatter.format(new Date(date))

export const formatEventDay = ({ startsAt }: Pick<EventItem, 'startsAt'>): string =>
  format(day, startsAt)

const DAY = 24 * 60 * 60 * 1000

export function formatEventTime({ startsAt, endsAt }: Pick<EventItem, 'startsAt' | 'endsAt'>) {
  const start = `${format(weekday, startsAt)}, ${format(time, startsAt)}`
  const end = format(time, endsAt)
  // A meeting that only ends after midnight still belongs to its evening.
  const isLong = Date.parse(endsAt) - Date.parse(startsAt) >= DAY
  return isLong ? `${start} — ${format(day, endsAt)}, ${end}` : `${start}–${end}`
}

const clock = inBatumi({ dateStyle: 'short', timeStyle: 'short' })

/** What a clock in Batumi shows, as a date of this browser: the calendar of Payload counts in such dates. */
export function asClockTime(date: string): Date {
  const [day = 1, month = 1, year = 0, hours = 0, minutes = 0] =
    clock.format(new Date(date)).match(/\d+/g)?.map(Number) ?? []
  return new Date(year, month - 1, day, hours, minutes)
}
