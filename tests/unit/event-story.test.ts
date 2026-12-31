import { expect, it } from 'vitest'

import { hasStory } from '@/lib/events/story'

import { insertion, paragraph, story } from '../../scripts/seed/story'

it.each([
  ['nothing', null, false],
  ['an editor that was opened', story(paragraph('')), false],
  ['empty lines', story(paragraph(''), paragraph('')), false],
  ['a word', story(paragraph(''), paragraph('Чай')), true],
  ['only an insertion', story(insertion('divider')), true],
])('%s: is it a story?', (_, value, expected) => {
  expect(hasStory({ story: value })).toBe(expected)
})
