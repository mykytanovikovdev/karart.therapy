import { expect, it } from 'vitest'

import { formatHours } from '@/lib/opening-hours'

const hours = { opens: '10:00', closes: '18:00' }

it.each([
  [['Friday', 'Monday', 'Tuesday'], 'Понедельник, вторник, пятница, с 10:00 до 18:00'],
  [
    ['Monday', 'Tuesday', 'Wednesday', 'Saturday'],
    'Понедельник — среда, суббота, с 10:00 до 18:00',
  ],
  [['Sunday'], 'Воскресенье, с 10:00 до 18:00'],
  [[], 'Приём с 10:00 до 18:00'],
  [null, 'Приём с 10:00 до 18:00'],
] as const)('%j is written as "%s"', (days, expected) => {
  expect(formatHours({ ...hours, days: days && [...days] })).toBe(expected)
})
