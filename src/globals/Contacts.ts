import { line, matching, paragraphs, section, webAddress } from '@/fields'

import { page } from './page'

const time = (name: string, label: string) =>
  matching(name, label, {
    pattern: /^([01]\d|2[0-3]):[0-5]\d$/,
    message: 'Часы и минуты, например 10:00',
  })

/** The footer and the markup for search engines take the address and the links from here, too. */
export const Contacts = page({
  slug: 'contacts',
  interfaceName: 'ContactsPage',
  label: 'Контакты',
  description: 'Адрес, часы, Telegram и Instagram. Отсюда они попадают и вниз каждой страницы.',
  isPermanent: true,
  fields: [
    webAddress('telegram', 'Telegram', { description: 'Ссылка, например https://t.me/name.' }),
    webAddress('instagram', 'Instagram', {
      description: 'Ссылка, например https://www.instagram.com/name.',
    }),
    section('office', 'Кабинет', [
      line('title', 'Заголовок'),
      line('city', 'Город'),
      line('street', 'Улица и дом'),
      webAddress('map', 'Ссылка на карту', {
        description: 'В Google Картах: Поделиться → Копировать ссылку.',
      }),
      paragraphs('directions', 'Как найти вход', { required: false }),
      {
        name: 'photos',
        type: 'upload',
        relationTo: 'media',
        hasMany: true,
        maxRows: 2,
        label: 'Фото',
        admin: { description: 'До двух.' },
      },
    ]),
    section('hours', 'Часы приёма', [
      {
        name: 'days',
        type: 'select',
        hasMany: true,
        label: 'Дни',
        options: [
          { label: 'Понедельник', value: 'Monday' },
          { label: 'Вторник', value: 'Tuesday' },
          { label: 'Среда', value: 'Wednesday' },
          { label: 'Четверг', value: 'Thursday' },
          { label: 'Пятница', value: 'Friday' },
          { label: 'Суббота', value: 'Saturday' },
          { label: 'Воскресенье', value: 'Sunday' },
        ],
      },
      { type: 'row', fields: [time('opens', 'С'), time('closes', 'До')] },
    ]),
    section('online', 'Онлайн', [line('title', 'Заголовок'), paragraphs('text', 'Текст')]),
  ],
})
