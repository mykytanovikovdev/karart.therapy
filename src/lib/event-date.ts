import type { EventItem } from '@/payload-types'

/** The time is always that of the office, wherever the page is rendered. */
const inBatumi = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('ru', { timeZone: 'Asia/Tbilisi', ...options })

const day = inBatumi({ day: 'numeric', month: 'long' })
const weekday = inBatumi({ weekday: 'long' })
const time = inBatumi({ hour: '2-digit', minute: '2-digit' })

export const formatEventDay = ({ startsAt }: Pick<EventItem, 'startsAt'>): string =>
  day.format(new Date(startsAt))

export function formatEventTime({ startsAt, endsAt }: Pick<EventItem, 'startsAt' | 'endsAt'>) {
  const [start, end] = [new Date(startsAt), new Date(endsAt)]
  return `${weekday.format(start)}, ${time.format(start)}–${time.format(end)}`
}
