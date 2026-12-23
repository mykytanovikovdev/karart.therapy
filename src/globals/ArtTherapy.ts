import { closing, line, paragraphs, rows, section, webAddress } from '@/fields'

import { page } from './page'

export const ArtTherapy = page({
  slug: 'art-therapy',
  interfaceName: 'ArtTherapyPage',
  label: 'Об арт-терапии',
  description: 'Что это такое, почему помогает и какие есть исследования.',
  fields: [
    section('about', 'О методе', [
      line('title', 'Заголовок'),
      line('highlight', 'Главная мысль'),
      paragraphs('text', 'Текст'),
    ]),
    section('reasons', 'Почему помогает', [
      line('title', 'Заголовок'),
      rows('items', {
        label: 'Причины',
        one: 'причину',
        fields: [line('title', 'Коротко'), paragraphs('text', 'Пояснение')],
      }),
    ]),
    section('studies', 'Исследования', [
      line('title', 'Заголовок'),
      paragraphs('text', 'Вступление'),
      rows('items', {
        label: 'Исследования',
        one: 'исследование',
        fields: [
          line('title', 'Вывод'),
          paragraphs('text', 'Что выяснили'),
          line('source', 'Источник', { description: 'Авторы, журнал и год.' }),
          webAddress('link', 'Ссылка на источник'),
        ],
      }),
    ]),
    closing(),
  ],
})
