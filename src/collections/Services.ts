import type { NumberFieldSingleValidation } from 'payload'
import { number } from 'payload/shared'

import type { Service } from '@/payload-types'

import { line, paragraphs, price } from '@/fields'

import { pagePaths } from '@/lib/paths'

import { contentCollection } from './content'

const isUpperPrice: NumberFieldSingleValidation = (value, options) => {
  const { priceFrom } = options.siblingData as Partial<Service>
  if (typeof value === 'number' && value <= (priceFrom ?? 0)) {
    return 'Должно быть больше, чем «Цена». Если цена одна, оставьте поле пустым.'
  }
  return number(value, options)
}

export const Services = contentCollection({
  slug: 'services',
  path: pagePaths['services-page'],
  labels: { singular: 'Услуга', plural: 'Услуги и цены' },
  admin: {
    defaultColumns: ['title', 'priceFrom', 'currency', '_status'],
    description:
      'Показываются на страницах «Услуги» и «Цены» в том же порядке. Чтобы поменять порядок, потяните за точки слева.',
  },
  orderable: true,
  fields: [
    line('title', 'Название'),
    {
      name: 'kind',
      type: 'select',
      label: 'Вид услуги',
      required: true,
      defaultValue: 'therapy',
      options: [
        { label: 'Встреча-знакомство', value: 'introduction' },
        { label: 'Терапия', value: 'therapy' },
        { label: 'Группа или вечеринка', value: 'meeting' },
      ],
      admin: {
        description:
          'От вида зависит раздел на странице «Цены» и кнопка: к записи на знакомство или к анонсам.',
      },
    },
    line('duration', 'Сколько длится', { description: 'Например: 1,5 часа.' }),
    {
      name: 'format',
      type: 'select',
      label: 'Где проходит',
      required: true,
      defaultValue: 'both',
      options: [
        { label: 'Очно или онлайн', value: 'both' },
        { label: 'Очно', value: 'offline' },
        { label: 'Онлайн', value: 'online' },
      ],
    },
    {
      type: 'row',
      fields: [
        price('priceFrom', 'Цена'),
        {
          name: 'priceTo',
          type: 'number',
          label: 'До',
          validate: isUpperPrice,
          admin: { description: 'Только если цена бывает разной.' },
        },
        {
          name: 'currency',
          type: 'select',
          label: 'Валюта',
          required: true,
          defaultValue: 'EUR',
          options: [
            { label: 'Евро', value: 'EUR' },
            { label: 'Лари', value: 'GEL' },
          ],
        },
      ],
    },
    paragraphs('summary', 'Коротко', {
      required: false,
      description:
        'Строка под названием на странице «Цены». Лучше одно короткое предложение, можно оставить пустым.',
    }),
    paragraphs('description', 'Подробно', { description: 'Для страницы «Услуги».' }),
    paragraphs('suits', 'Кому подходит', { required: false }),
  ],
})
