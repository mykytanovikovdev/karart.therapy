import { closing, line, list, paragraphs, photo, rows, section } from '@/fields'

import { page } from './page'

export const About = page({
  slug: 'about',
  interfaceName: 'AboutPage',
  label: 'Обо мне',
  description: 'Ваш рассказ о себе: подход, образование, с кем работаете.',
  fields: [
    photo('photo', 'Фото'),
    section('approach', 'Подход', [
      line('title', 'Заголовок'),
      line('highlight', 'Главная мысль'),
      paragraphs('text', 'Текст'),
    ]),
    section('education', 'Образование и практика', [
      line('title', 'Заголовок'),
      rows('groups', {
        label: 'Списки',
        one: 'список',
        fields: [line('title', 'Заголовок'), list('items', 'Пункты')],
      }),
    ]),
    section('clients', 'С кем работаю', [line('title', 'Заголовок'), paragraphs('text', 'Текст')]),
    closing(),
  ],
})
