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

export const formatEventTime = ({ startsAt, endsAt }: Pick<EventItem, 'startsAt' | 'endsAt'>) =>
  `${format(weekday, startsAt)}, ${format(time, startsAt)}–${format(time, endsAt)}`
