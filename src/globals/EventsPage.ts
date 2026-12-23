import { line, paragraphs, section } from '@/fields'

import { page } from './page'

export const EventsPage = page({
  slug: 'events-page',
  interfaceName: 'EventsPage',
  label: 'Анонсы: тексты страницы',
  description: 'Вступление и что показать, когда встреч нет. Сами встречи — в разделе «Анонсы».',
  fields: [
    section('empty', 'Когда анонсов нет', [
      line('title', 'Заголовок'),
      paragraphs('text', 'Текст'),
    ]),
    section('follow', 'Где следить за новыми', [
      line('title', 'Заголовок'),
      paragraphs('text', 'Текст'),
    ]),
  ],
})
