import { closing, line, paragraphs, section } from '@/fields'
import { PLACE_HINT } from '@/lib/first-meeting'

import { page } from './page'

export const MethodsPage = page({
  slug: 'methods-page',
  interfaceName: 'MethodsPage',
  label: 'Направления: общие тексты',
  description: 'Страница со списком и то, что повторяется на странице каждого направления.',
  isPermanent: true,
  fields: [
    closing(),
    section('meeting', 'На странице каждого направления: как проходит встреча', [
      line('title', 'Заголовок'),
      paragraphs('before', 'Первый шаг: разговор'),
      paragraphs('after', 'Последний шаг: снова словами'),
    ]),
    section('note', 'На странице каждого направления: примечание', [
      line('title', 'Заголовок'),
      paragraphs('text', 'Текст', { description: PLACE_HINT }),
    ]),
  ],
})
