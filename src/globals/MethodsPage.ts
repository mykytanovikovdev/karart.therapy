import { closing, line, paragraphs, section } from '@/fields'

import { page } from './page'

export const MethodsPage = page({
  slug: 'methods-page',
  interfaceName: 'MethodsPage',
  label: 'Страница направлений',
  fields: [
    closing(),
    section('meeting', 'На странице каждого направления: как проходит встреча', [
      line('title', 'Заголовок'),
      paragraphs('before', 'Первый шаг: разговор'),
      paragraphs('after', 'Последний шаг: снова словами'),
    ]),
    section('note', 'На странице каждого направления: примечание', [
      line('title', 'Заголовок'),
      paragraphs('text', 'Текст'),
    ]),
  ],
})
