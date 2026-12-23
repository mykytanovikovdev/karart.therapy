import { closing, line, list, paragraphs, section } from '@/fields'

import { page } from './page'

export const ServicesPage = page({
  slug: 'services-page',
  interfaceName: 'ServicesPage',
  label: 'Страница услуг',
  fields: [
    section('help', 'С чем работаю', [line('title', 'Заголовок'), list('items', 'Запросы')]),
    section('limits', 'С чем не работаю', [
      line('title', 'Заголовок'),
      list('items', 'Запросы'),
      paragraphs('text', 'Текст под списком'),
    ]),
    closing(),
  ],
})
