import { expect, it } from 'vitest'

import { typograph } from '@/lib/typograph'

it.each([
  ['с тревогой и в кризис', 'с\u00a0тревогой и\u00a0в\u00a0кризис'],
  ['Очно в Батуми', 'Очно в\u00a0Батуми'],
  ['1 час, 30 минут', '1\u00a0час, 30\u00a0минут'],
  ['Цены — на странице', 'Цены\u00a0— на\u00a0странице'],
  ['Арт-терапия', 'Арт-\u2060терапия'],
  ['ул. Выдуманная, 1', 'ул.\u00a0Выдуманная,\u00a01'],
  ['кто-то из нас', 'кто-то из\u00a0нас'],
  ['Мы и', 'Мы и'],
])('"%s" does not break in the wrong place', (text, expected) => {
  expect(typograph(text)).toBe(expected)
})
