import type { DateField, DateFieldValidation } from 'payload'
import { date } from 'payload/shared'

import type { EventItem } from '@/payload-types'

import { line, paragraphs, price } from '@/fields'

import { pagePaths } from '@/lib/paths'

import { contentCollection } from './content'

const isAfterStart: DateFieldValidation = (value, options) => {
  const { startsAt } = options.siblingData as Partial<EventItem>
  if (value && startsAt && new Date(value) <= new Date(startsAt)) {
    return 'Встреча должна закончиться позже, чем началась.'
  }
  return date(value, options)
}

/** The time is always that of Batumi, wherever the phone of the editor is. */
const time = (
  name: string,
  label: string,
  { admin, ...options }: Partial<DateField> = {},
): DateField => ({
  name,
  type: 'date',
  label,
  required: true,
  index: true,
  timezone: {
    defaultTimezone: 'Asia/Tbilisi',
    supportedTimezones: [{ label: 'Батуми', value: 'Asia/Tbilisi' }],
  },
  admin: {
    date: {
      pickerAppearance: 'dayAndTime',
      displayFormat: 'd MMMM yyyy, HH:mm',
      timeFormat: 'HH:mm',
      overrides: { timeCaption: 'Время' },
    },
    ...admin,
  },
  ...options,
})

export const Events = contentCollection({
  slug: 'events',
  path: pagePaths['events-page'],
  labels: { singular: 'Анонс', plural: 'Анонсы' },
  typescript: { interface: 'EventItem' },
  admin: {
    defaultColumns: ['title', 'startsAt', '_status'],
    description: 'Встречи с датой на странице «Анонсы». Прошедшие исчезают с сайта сами.',
  },
  defaultSort: '-startsAt',
  fields: [
    line('title', 'Название', { description: 'Например: Группа «Бережно к себе».' }),
    time('startsAt', 'Начало'),
    time('endsAt', 'Конец', {
      validate: isAfterStart,
      admin: { components: { Field: '/components/admin/EndField#EndField' } },
    }),
    price('price', 'Цена в лари'),
    line('place', 'Где', {
      required: false,
      description: 'Только если встреча не в кабинете.',
    }),
    paragraphs('text', 'О встрече'),
  ],
})
