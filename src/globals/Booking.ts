import { line, paragraphs, section } from '@/fields'
import { PLACE_HINT } from '@/lib/first-meeting'

import { page } from './page'

export const Booking = page({
  slug: 'booking',
  interfaceName: 'BookingPage',
  label: 'Запись: тексты страницы',
  description:
    'Страница с формой, на неё ведут кнопки «Записаться». Сами заявки — в разделе «Заявки».',
  isPermanent: true,
  fields: [
    section('meeting', 'На что записывается человек', [
      line('title', 'Коротко', { description: PLACE_HINT }),
      paragraphs('text', 'Подробнее'),
    ]),
    section('thanks', 'Что видно после отправки', [
      line('title', 'Заголовок'),
      paragraphs('text', 'Текст', {
        description: 'Когда и как вы ответите. Пишите срок, который точно сможете выдержать.',
      }),
    ]),
  ],
})
