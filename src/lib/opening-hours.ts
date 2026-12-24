import { ui } from '@/content/ui.ru'
import type { ContactsPage } from '@/payload-types'

type Hours = ContactsPage['hours']
type Day = NonNullable<Hours['days']>[number]

const WEEK = Object.keys(ui.weekdays) as Day[]

/** "Понедельник — среда, пятница": three days in a row or more become a range. */
function formatDays(days: Day[]): string {
  const runs: Day[][] = []
  for (const [index, day] of WEEK.entries()) {
    if (!days.includes(day)) continue
    const previous = WEEK[index - 1]
    const run = runs.at(-1)
    if (run && previous && run.includes(previous)) run.push(day)
    else runs.push([day])
  }
  const names = runs
    .flatMap((run) => (run.length > 2 ? [[run[0], run.at(-1)] as Day[]] : run.map((day) => [day])))
    .map((run) => run.map((day) => ui.weekdays[day]).join(' — '))
    .join(', ')
    .toLowerCase()
  return names.charAt(0).toUpperCase() + names.slice(1)
}

export const formatHours = ({ days, opens, closes }: Hours): string =>
  `${days?.length ? `${formatDays(days)},` : ui.contacts.reception} ${ui.contacts.hours(opens, closes)}`
