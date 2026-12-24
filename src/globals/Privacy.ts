import { richText } from '@/fields'

import { page } from './page'

export const Privacy = page({
  slug: 'privacy',
  interfaceName: 'PrivacyPage',
  label: 'Политика конфиденциальности',
  description: 'Как вы обращаетесь с личными данными. Меняйте осторожно: это обещание посетителям.',
  isPermanent: true,
  fields: [
    richText('content', 'Текст', {
      description: 'Из заголовков собирается оглавление страницы.',
    }),
  ],
})
