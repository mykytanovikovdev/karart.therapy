import { closing, line, list, paragraphs, photo, section } from '@/fields'

import { PLACE_HINT } from '@/lib/first-meeting'

import { page } from './page'

export const Home = page({
  slug: 'home',
  interfaceName: 'HomePage',
  label: 'Главная',
  description: 'Первая страница, которую видит посетитель.',
  isPermanent: true,
  fields: [
    line('slogan', 'Фраза под заголовком', {
      description: 'Крупно, между заголовком и вступлением.',
    }),
    photo('portrait', 'Портрет без фона', {
      description: 'PNG или WebP с прозрачным фоном: портрет лежит поверх бумаги.',
    }),
    photo('photoAbove', 'Маленькое фото слева вверху от портрета'),
    photo('photo', 'Маленькое фото справа внизу от портрета'),
    section('requests', 'С чем приходят', [
      line('title', 'Заголовок'),
      list('items', 'Фразы'),
      paragraphs('text', 'Текст под фразами'),
    ]),
    section('artTherapy', 'Что такое арт-терапия', [
      line('title', 'Заголовок'),
      line('highlight', 'Главная мысль'),
      paragraphs('text', 'Текст'),
      line('noteTitle', 'Заголовок примечания'),
      paragraphs('noteText', 'Примечание'),
    ]),
    section('methods', 'Направления', [
      line('title', 'Заголовок'),
      {
        name: 'items',
        type: 'relationship',
        relationTo: 'methods',
        hasMany: true,
        required: true,
        maxRows: 3,
        label: 'Какие показать',
        filterOptions: { _status: { equals: 'published' } },
        admin: {
          description:
            'До трёх. Порядок меняется перетаскиванием. Тексты и рисунки меняются в разделе «Направления».',
          allowCreate: false,
        },
      },
    ]),
    section('start', 'Как начать', [line('title', 'Заголовок'), list('steps', 'Шаги', PLACE_HINT)]),
    closing(),
  ],
})
