import type { EventItem } from '@/payload-types'

type Story = NonNullable<EventItem['story']>
type Node = Story['root']['children'][number]

const text = (value: string): Node => ({
  type: 'text',
  version: 1,
  text: value,
  format: 0,
  detail: 0,
  mode: 'normal',
  style: '',
})

const element = { version: 1, indent: 0, format: '', direction: null } as const

export const paragraph = (value: string): Node => ({
  ...element,
  type: 'paragraph',
  children: value ? [text(value)] : [],
})

export const heading = (value: string): Node => ({
  ...element,
  type: 'heading',
  tag: 'h2',
  children: [text(value)],
})

let insertions = 0

/** What the editor of an event puts into a story from its menu. */
export const insertion = (blockType: string, fields: object = {}): Node => ({
  type: 'block',
  version: 2,
  format: '',
  fields: { id: `insertion-${++insertions}`, blockType, ...fields },
})

export const story = (...children: Node[]): Story => ({
  root: { ...element, type: 'root', children },
})
