import { expect, it } from 'vitest'

import { toSections } from '@/lib/text-sections'

const text = (value: string) => ({ type: 'text', version: 1, text: value })
const paragraph = (value: string) => ({ type: 'paragraph', version: 1, children: [text(value)] })
const heading = (tag: string, ...values: string[]) => ({
  type: 'heading',
  version: 1,
  tag,
  children: values.map(text),
})
const sections = (...children: object[]) => toSections({ root: { children } } as never)

it('splits a text at its main headings', () => {
  const result = sections(
    paragraph('Before'),
    heading('h2', 'Встречи ', 'и оплата'),
    heading('h3', 'Онлайн'),
    paragraph('Text'),
    heading('h2', '«Возраст»'),
  )

  expect(result.map((section) => section.heading)).toEqual([
    undefined,
    { id: 'встречи-и-оплата', title: 'Встречи и оплата' },
    { id: 'возраст', title: '«Возраст»' },
  ])
  expect(result.map(({ nodes }) => nodes.length)).toEqual([1, 2, 0])
})

it('gives equal headings different addresses', () => {
  const ids = sections(heading('h2', 'Оплата'), heading('h2', 'Оплата')).map((s) => s.heading?.id)
  expect(new Set(ids).size).toBe(2)
})

it('accepts an empty text', () => {
  expect(sections()).toEqual([])
})
