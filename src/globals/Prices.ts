import { line, richText, rows, section } from '@/fields'

import { page } from './page'

export const Prices = page({
  slug: 'prices',
  interfaceName: 'PricesPage',
  label: 'Цены: тексты страницы',
  description: 'Оплата, перенос встреч и частые вопросы. Сами цены — в разделе «Услуги и цены».',
  fields: [
    section('payment', 'Оплата и перенос', [
      line('title', 'Заголовок', { required: false }),
      richText('text', 'Текст', {
        required: false,
        description: 'Пока текста нет, раздел не показывается.',
      }),
    ]),
    section('faq', 'Частые вопросы', [
      line('title', 'Заголовок'),
      rows('items', {
        label: 'Вопросы',
        one: 'вопрос',
        fields: [line('question', 'Вопрос'), richText('answer', 'Ответ')],
      }),
    ]),
  ],
})
