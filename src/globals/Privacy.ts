import { richText } from '@/fields'

import { page } from './page'

export const Privacy = page({
  slug: 'privacy',
  interfaceName: 'PrivacyPage',
  label: 'Политика конфиденциальности',
  fields: [
    richText('content', 'Текст', {
      description: 'Из заголовков собирается оглавление страницы.',
    }),
  ],
})
