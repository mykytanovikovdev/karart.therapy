import { line, matching, paragraphs, photo } from '@/fields'
import { refuseTaken } from '@/fields/refuse-taken'

import { pagePaths } from '@/lib/paths'

import { contentCollection } from './content'

export const Methods = contentCollection({
  slug: 'methods',
  path: pagePaths['methods-page'],
  labels: { singular: 'Направление', plural: 'Направления' },
  admin: {
    defaultColumns: ['title', '_status', 'slug'],
    description:
      'У каждого своя страница на сайте. Чтобы поменять порядок, потяните за точки слева.',
  },
  orderable: true,
  fields: [
    line('title', 'Название'),
    {
      ...matching('slug', 'Адрес страницы', {
        pattern: /^[a-z0-9]+(-[a-z0-9]+)*$/,
        message: 'Только маленькие английские буквы, цифры и дефис. Например: sand-therapy',
        description:
          'По-английски, например sand-therapy. После публикации не меняйте: старые ссылки перестанут открываться.',
      }),
      unique: true,
      hooks: { beforeValidate: [refuseTaken] },
    },
    paragraphs('lead', 'Коротко о направлении', {
      description: 'На главной, в списке направлений и вверху страницы.',
    }),
    line('material', 'Одним словом', {
      description: 'Для переключателя на главной, например: Глина.',
    }),
    line('linkText', 'Текст ссылки на страницу', {
      required: false,
      description: 'Например: Подробнее о песочной терапии.',
    }),
    {
      name: 'theme',
      type: 'select',
      label: 'Рисунок и фон',
      required: true,
      options: [
        { label: 'Цветок и краски', value: 'paint' },
        { label: 'Фотоаппарат и альбом', value: 'photo' },
        { label: 'Глина', value: 'clay' },
        { label: 'Песок', value: 'sand' },
        { label: 'Карты', value: 'cards' },
        { label: 'Кукла и ткань', value: 'cloth' },
      ],
    },
    paragraphs('materials', 'Что будет под рукой'),
    paragraphs('process', 'Творческая работа', {
      description: 'Второй шаг в разделе «Как проходит встреча».',
    }),
    photo('photo', 'Фото'),
  ],
})
